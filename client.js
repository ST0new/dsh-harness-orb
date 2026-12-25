/**
 * Browser half of the attention-reminder bundle.
 *
 * Two sources, both already in the page:
 *
 *   `uiSession.sessionStatus` — the per-Session UI status the sidebar's dots are
 *   drawn from: `running`, `pendingInteraction`, `completionUnread`.
 *   `sessions.list` — the Session catalog rows, used for the session's own title
 *   and for telling subagent rows from rows the user can return to.
 *
 * Comparing successive status snapshots yields the two moments worth calling the
 * user back. Both arrive over the page's existing connection, so the reminder
 * still fires while the window is minimized — a timer-based poll would be
 * throttled by the browser in a hidden window.
 *
 * Every reminder that still waits — a finished turn nobody opened, an approval or
 * a question nobody answered — is chased for as long as it stays unhandled, not for
 * a fixed number of repeats: the user who saw the dot, walked away and forgot it
 * is still called back an hour later. Each state owns its own sound slot, either
 * the synthesized chime below or one audio file the user replaces it with: a
 * replacement is decoded onto the same unlocked AudioContext and stored in
 * IndexedDB, so the reminder keeps working while minimized.
 *
 * The preferences are rows on the bundle's own detail page, through the
 * `plugins.bundle.config` seat keyed by this package's name.
 */
window.__ModuleLoader__.load({
  id: 'dsh-harness-orb',
  factory(require) {
    const React = require('react')
    const h = React.createElement

    /** Page-local switches; the reminder has no Host configuration. */
    /** The pre-split master switch seeds both channels when their own key is absent. */
    const LEGACY_ENABLED_KEY = 'dsh-harness-orb.reminders'
    const SOUND_ENABLED_KEY = 'dsh-harness-orb.sound-enabled'
    const NOTIFY_ENABLED_KEY = 'dsh-harness-orb.notify-enabled'
    const VOLUME_KEY = 'dsh-harness-orb.repeat-volume'
    /** Whether unhandled reminders keep chasing, how often, and for how many repeats. */
    const REPEAT_ENABLED_KEY = 'dsh-harness-orb.repeat-enabled'
    const REPEAT_INTERVAL_KEY = 'dsh-harness-orb.repeat-interval'
    const REPEAT_INTERVAL_DEFAULT = 60
    const REPEAT_INTERVAL_CHOICES = [30, 60, 180, 300, 600]
    const REPEAT_COUNT_KEY = 'dsh-harness-orb.repeat-count'
    const REPEAT_COUNT_DEFAULT = 3
    const REPEAT_COUNT_CHOICES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    /** Daily quiet window. */
    const QUIET_KEY = 'dsh-harness-orb.quiet-daily'
    const QUIET_FROM_KEY = 'dsh-harness-orb.quiet-from'
    const QUIET_TO_KEY = 'dsh-harness-orb.quiet-to'
    /** One-off pause: the stored value is the timestamp at which it ends. */
    const SNOOZE_KEY = 'dsh-harness-orb.snooze-until'
    /** How long a system notification stays on screen, in seconds. */
    const NOTIFY_DWELL_KEY = 'dsh-harness-orb.notify-seconds'
    const NOTIFY_DWELL_DEFAULT = 10
    const NOTIFY_DWELL_CHOICES = [5, 10, 30, 60]
    /** Content-revisioned package asset, resolved by the page's module carrier. */
    const NOTIFY_ICON_REFERENCE = 'plugins/dsh-harness-orb/assets/notify-69048277ac23.png'
    /** How wide "workspace · session" may get before the workspace is dropped. */
    const NOTIFICATION_SUBJECT_MAX_WIDTH = 56
    /** Code points a toast font lays out as two half-width cells. */
    const WIDE_CHARACTER = /[\u1100-\u115F\u2329\u232A\u2E80-\uA4CF\uAC00-\uD7A3\uF900-\uFAFF\uFE10-\uFE19\uFE30-\uFE6F\uFF00-\uFF60\uFFE0-\uFFE6\u{1F300}-\u{1FAFF}\u{20000}-\u{3FFFD}]/u
    /** DSH's automatic first-use Workspace title; the UI shows it localized. */
    const DEFAULT_WORKSPACE_TITLE = 'default-workspace'
    /** Gain per announcement stage: first, first repeat, last reminder. */
    const VOLUME_STEPS = [1, 1.5, 2]
    /** Tag prefix; kind and session keep two different reminders from replacing each other. */
    const NOTIFICATION_TAG = 'dsh-harness-orb'
    /** Two reminders closer together than this share one chime. */
    const CHIME_GAP_MS = 350
    /** Daily quiet window, as minutes after midnight; start after end crosses midnight. */
    const QUIET_FROM_DEFAULT = 22 * 60
    const QUIET_TO_DEFAULT = 8 * 60
    /** A one-off pause stores the instant it ends, so a sleep/restart keeps it. */
    const SNOOZE_MORNING_HOUR = 8
    /** A replacement longer than this is cut here, so a song cannot ring for minutes. */
    const SOUND_MAX_SECONDS = 5
    /** A chosen playback segment shorter than this would be inaudible. */
    const SOUND_MIN_SECONDS = 0.3
    /** A dismissed notification prompt must not be re-opened on every later click. */
    const PERMISSION_ATTEMPTS = 2
    /** Custom sounds live in IndexedDB: no localStorage quota shared with preferences. */
    const SOUND_DB = 'dsh-harness-orb'
    const SOUND_STORE = 'sounds'
    const SOUND_MAX_BYTES = 4 * 1024 * 1024
    /** One configurable sound per reminder state. */
    const SOUND_SLOTS = ['done', 'approval', 'question']
    /** Half-hour clock positions offered by the quiet-hour pickers. */
    const TIME_OPTIONS = []
    for (let minute = 0; minute < 24 * 60; minute += 30) TIME_OPTIONS.push(minute)

    const STYLE = [
      // Setting-Cell geometry, shared with the shipped preference rows this row
      // sits beside (Language, Appearance, Composer Enter): a 48px gutter keeps
      // the label clear of its control, and narrow panels squeeze the label only.
      '.dsh-orb-row { display: flex; align-items: center; flex-wrap: wrap; gap: 8px;',
      '  padding: 16px 0; border-bottom: 0.5px solid var(--dsw-alias-border-l2); }',
      '.dsh-orb-text { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 4px; padding-right: 48px; }',
      '@media (max-width: 767px) {',
      "  html:not([data-windows-titlebar]):not([data-platform='darwin']) .dsh-orb-text { padding-right: 16px; }",
      '}',
      '.dsh-orb-title { font-size: 14px; font-weight: 400; line-height: 22px; color: var(--dsw-alias-label-primary); }',
      '.dsh-orb-desc { font-size: 12px; font-weight: 400; line-height: 18px; color: var(--dsw-alias-label-tertiary); overflow-wrap: anywhere; }',
      '.dsh-orb-desc[data-tone="error"] { color: var(--dsw-alias-state-error-primary); }',
      // This bundle's detail file is intentionally empty; hide the blank frame
      // DSH still draws for it, on this bundle's page only.
      '[data-plugin-detail="dsh-harness-orb"] [data-detail-document] { display: none; }',
      '.dsh-orb-option { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-top: 2px;',
      '  font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }',
      '.dsh-orb-range { width: 96px; height: 18px; margin: 0; padding: 0; flex: none;',
      '  accent-color: var(--dsw-alias-brand-primary); background: transparent; cursor: pointer; }',
      '.dsh-orb-range:focus-visible {',
      '  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary));',
      '  outline-offset: 2px; border-radius: var(--dsw-radius-xs); }',
      '.dsh-orb-value { min-width: 40px; font-variant-numeric: tabular-nums;',
      '  color: var(--dsw-alias-label-secondary); }',
      '.dsh-orb-hint { color: var(--dsw-alias-label-tertiary); }',
      '.dsh-orb-actions { display: flex; align-items: center; gap: 8px; flex: none; margin-left: auto;',
      '  flex-wrap: wrap; justify-content: flex-end; }',
      '.dsh-orb-action-label { font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-secondary); }',
      '.dsh-orb-channel { display: inline-flex; align-items: center; gap: 8px; }',
      '.dsh-orb-row[data-disabled="true"] .dsh-orb-text { opacity: 0.45; }',
      '.dsh-orb-select:disabled { opacity: 0.45; cursor: not-allowed; }',
      '.dsh-orb-group { display: flex; flex-direction: column; }',
      '.dsh-orb-group-title { padding: 18px 0 0; font-size: 14px; font-weight: 500; line-height: 22px;',
      '  color: var(--dsw-alias-label-secondary); }',
      '.dsh-orb-dash { font-size: 12px; line-height: 18px; color: var(--dsw-alias-label-tertiary); }',
      // A native select paints its own light box on Windows, which turns into
      // white-on-white once the theme makes the label light. Strip the native
      // appearance and give it the same pill geometry as the shipped preference
      // selectors (36px, 14/22, --dsw-radius-md, module-platform surface).
      '.dsh-orb-select-wrap { position: relative; display: inline-flex; align-items: center; flex: none; }',
      '.dsh-orb-select { box-sizing: border-box; display: inline-flex; align-items: center;',
      '  height: 36px; padding: 0 26px 0 14px; border: none;',
      '  border-radius: var(--dsw-radius-md); cursor: pointer;',
      '  appearance: none; -webkit-appearance: none;',
      '  background-color: var(--dsw-alias-bg-module-platform);',
      '  font: inherit; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); }',
      '.dsh-orb-select option { background-color: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); }',
      '.dsh-orb-chevron { position: absolute; right: 10px; display: flex; pointer-events: none;',
      '  color: var(--dsw-alias-label-secondary); }',
      '.dsh-orb-action { box-sizing: border-box; height: 36px; padding: 0 12px; border: none;',
      '  border-radius: var(--dsw-radius-md); background: transparent; cursor: pointer;',
      '  font: inherit; font-size: 14px; line-height: 22px; color: var(--dsw-alias-label-primary); }',
      '@media (hover: hover) {',
      '  .dsh-orb-action:hover { background: var(--dsw-alias-interactive-bg-hover); }',
      '  .dsh-orb-select:hover {',
      '    background-color: color-mix(in srgb, var(--dsw-alias-bg-module-platform), var(--dsw-alias-label-primary) 6%); }',
      '}',
      '.dsh-orb-action:active { background: var(--dsw-alias-interactive-bg-active, var(--dsw-alias-interactive-bg-hover)); }',
      // Switch geometry and colours follow the shipped Switch control: a 36x20
      // track, a 16px thumb 2px in, and the on-state thumb in the foreground tone.
      '.dsh-orb-switch { box-sizing: border-box; position: relative; flex: none; width: 36px; height: 20px;',
      '  padding: 0; border: none; border-radius: 999px; cursor: pointer;',
      '  background: var(--dsw-alias-border-l3); transition: background-color 120ms ease; }',
      '.dsh-orb-switch[aria-checked="true"] { background: var(--dsw-alias-brand-primary); }',
      '.dsh-orb-knob { position: absolute; top: 2px; left: 2px; width: 16px; height: 16px; border-radius: 50%;',
      '  background: var(--dsw-alias-switch-thumb); transition: transform 120ms ease; }',
      '.dsh-orb-switch[aria-checked="true"] .dsh-orb-knob {',
      '  transform: translateX(16px); background: var(--dsw-alias-label-primary-foreground); }',
      '.dsh-orb-action:focus-visible, .dsh-orb-select:focus-visible, .dsh-orb-switch:focus-visible {',
      '  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-focus-ring-color, var(--dsw-alias-brand-primary));',
      '  outline-offset: 2px; }',
    ].join('\n')

    const COPY = {
      zh: {
        rowTitle: '启用提醒',
        rowDescription: '铃声提醒和系统通知可分别开关。',
        soundSwitch: '铃声提醒',
        notifySwitch: '系统通知',
        notifyUnavailable: '系统通知未获授权。',
        notifyTitle: '系统通知',
        notifyDesc: '通知停留时间；「测试」只弹通知，不响铃。',
        notifyDwellLabel: '通知停留时间',
        notifySeconds: (seconds) => seconds + ' 秒',
        notifyTest: '测试',
        notifyTestTitle: '测试通知',
        notifyTestBody: '这是一条测试通知。',
        notifySent: '已发送测试通知。',
        notifyBlocked: '通知没弹出，请检查通知权限。',
        defaultWorkspace: '默认工作区',
        soundTitle: '提示音',
        soundSlotLabel: '提示音档位',
        soundStateDone: '完成',
        soundStateApproval: '待审批',
        soundStateQuestion: '待回答',
        summaryOn: '提醒：开',
        summaryOff: '提醒：关',
        soundNowDefaultFor: (state) => '当前：' + state + ' · 内置铃音',
        soundNowFor: (state, name) => '当前：' + state + ' · ' + name,
        soundPick: '选择文件…',
        soundPreview: '测试',
        soundReset: '恢复默认',
        soundSaved: '已更换提示音。',
        soundSavedLong: '已更换提示音，默认播放前 5 秒。',
        soundRemoved: '已恢复默认。',
        soundUndecodable: '无法解码，仍用原提示音。',
        soundTooBig: '文件超过 4 MB。',
        soundDiskFailed: '无法保存到本机，刷新后会恢复原提示音。',
        sessionPrefix: '会话：',
        repeatAgain: '再次提醒',
        waitingForSeconds: (seconds) => '已等 ' + seconds + ' 秒',
        waitingFor: (minutes) => '已等 ' + minutes + ' 分钟',
        repeatSoundTitle: '重复时加大音量',
        repeatSoundDesc: '第 2 次约 1.5 倍，之后 2 倍。',
        clipTitle: '播放片段',
        clipStart: '起点',
        clipLength: '时长',
        clipHint: '最长 5 秒',
        clipValue: (seconds) => seconds + 's',
        clipStartLabel: '播放起点（秒）',
        clipLengthLabel: '播放时长（秒）',
        lastReminderPrefix: '上次提醒',
        lastReminderKind: (kind) => kind === 'approval'
          ? '待审批'
          : kind === 'question' ? '待回答' : kind === 'done' ? '本轮已完成' : '需要你确认',
        lastReminderOutcome: (outcome) => ({
          rang: '已响铃并通知',
          system: '已用系统音',
          front: '窗口在前台，未响',
          viewing: '正在查看，未响',
          quiet: '免打扰中，未响',
          rangOnly: '已响铃，通知未弹出',
          failed: '通知未弹出',
          notified: '仅弹通知（铃声已关）',
          notifyOnlyFailed: '通知未弹出（铃声已关）',
        soundOnly: '仅响铃（系统通知已关）',
        soundOnlyFailed: '铃声未响（系统通知已关）',
        }[outcome] || ''),
        repeatGroupTitle: '重复配置',
        repeatEnabledTitle: '支持重复',
        repeatEnabledDesc: '开启后，未处理的提醒会继续重复。',
        repeatGapTitle: '重复的间隔',
        repeatGapDesc: '每隔多久重复一次（固定间隔）。',
        repeatCountTitle: '重复次数',
        repeatCountDesc: '首次提醒后，再重复多少次。',
        repeatIntervalLabel: (seconds) => seconds < 60 ? seconds + ' 秒' : (seconds / 60) + ' 分钟',
        repeatCountLabel: (count) => count + ' 次',
        quietTitle: '免打扰',
        quietDesc: '期间不响铃、不弹通知；结束后继续提醒。',
        quietDaily: '每日免打扰',
        quietDailyShort: '每日',
        quietDailyOn: (from, to, nextDay) => '每日 ' + from + '–' + to + (nextDay ? '（次日）' : ''),
        quietFromLabel: '每日免打扰开始时间',
        quietToLabel: '每日免打扰结束时间',
        quietSnoozeUntil: (time) => '已暂停到 ' + time,
        quietSnoozePick: '临时暂停…',
        quietSnooze30: '30 分钟',
        quietSnooze60: '1 小时',
        quietSnooze240: '4 小时',
        quietSnoozeMorning: '到明天 08:00',
        quietResume: '恢复提醒',
        quietEqual: '起止时间相同，不会免打扰。',
        doneTitle: '本轮已完成',
        approvalTitle: '等你批准',
        questionTitle: '等你回答',
        attentionTitle: '需要你确认',
      },
      en: {
        rowTitle: 'Enable reminders',
        rowDescription: 'Chimes and system notifications can be switched separately.',
        soundSwitch: 'Sound reminder',
        notifySwitch: 'System notifications',
        notifyUnavailable: 'System notifications are not allowed.',
        notifyTitle: 'System notification',
        notifyDesc: 'How long a notification stays; Test shows the card only, without sound.',
        notifyDwellLabel: 'Notification duration',
        notifySeconds: (seconds) => seconds + ' s',
        notifyTest: 'Test',
        notifyTestTitle: 'Test notification',
        notifyTestBody: 'This is a test notification.',
        notifySent: 'Test notification sent.',
        notifyBlocked: 'The notification did not appear — check notification permission.',
        defaultWorkspace: 'Default workspace',
        soundTitle: 'Reminder sound',
        soundSlotLabel: 'Reminder sound slot',
        soundStateDone: 'Finished',
        soundStateApproval: 'Approval',
        soundStateQuestion: 'Question',
        summaryOn: 'Reminders: on',
        summaryOff: 'Reminders: off',
        soundNowDefaultFor: (state) => 'Current: ' + state + ' · Built-in chime',
        soundNowFor: (state, name) => 'Current: ' + state + ' · ' + name,
        soundPick: 'Choose file…',
        soundPreview: 'Test',
        soundReset: 'Use default',
        soundSaved: 'Sound replaced.',
        soundSavedLong: 'Sound replaced; plays the first 5 seconds by default.',
        soundRemoved: 'Default restored.',
        soundUndecodable: 'Could not decode this file; keeping the previous sound.',
        soundTooBig: 'File is over the 4 MB limit.',
        soundDiskFailed: 'Could not save it here; the previous sound returns after a reload.',
        sessionPrefix: 'Session: ',
        repeatAgain: 'Reminder again',
        waitingForSeconds: (seconds) => 'waiting ' + seconds + ' s',
        waitingFor: (minutes) => 'waiting ' + minutes + ' min',
        repeatSoundTitle: 'Louder on repeats',
        repeatSoundDesc: 'About 1.5× on the second reminder, 2× after that.',
        clipTitle: 'Playback clip',
        clipStart: 'start',
        clipLength: 'length',
        clipHint: 'up to 5 s',
        clipValue: (seconds) => seconds + 's',
        clipStartLabel: 'Clip start (seconds)',
        clipLengthLabel: 'Clip length (seconds)',
        lastReminderPrefix: 'Last reminder',
        lastReminderKind: (kind) => kind === 'approval'
          ? 'approval'
          : kind === 'question' ? 'question' : kind === 'done' ? 'turn finished' : 'attention',
        lastReminderOutcome: (outcome) => ({
          rang: 'chimed and notified',
          system: 'system sound used',
          front: 'window in front, no sound',
          viewing: 'viewing, no sound',
          quiet: 'quiet hours, no sound',
          rangOnly: 'chimed, notification did not show',
          failed: 'notification did not show',
          notified: 'notification only (sound off)',
          notifyOnlyFailed: 'notification did not show (sound off)',
          soundOnly: 'chime only (notifications off)',
          soundOnlyFailed: 'chime failed (notifications off)',
        }[outcome] || ''),
        repeatGroupTitle: 'Repeat settings',
        repeatEnabledTitle: 'Repeat reminders',
        repeatEnabledDesc: 'When on, unhandled reminders keep repeating.',
        repeatGapTitle: 'Repeat interval',
        repeatGapDesc: 'How long between repeat reminders (fixed interval).',
        repeatCountTitle: 'Repeat count',
        repeatCountDesc: 'How many times to repeat after the first reminder.',
        repeatIntervalLabel: (seconds) => seconds < 60 ? seconds + ' s' : (seconds / 60) + ' min',
        repeatCountLabel: (count) => count + (count === 1 ? ' time' : ' times'),
        quietTitle: 'Quiet hours',
        quietDesc: 'No chime or notification during this time; reminders resume afterwards.',
        quietDaily: 'Daily quiet hours',
        quietDailyShort: 'Daily',
        quietDailyOn: (from, to, nextDay) => 'Daily ' + from + '–' + to + (nextDay ? ' (next day)' : ''),
        quietFromLabel: 'Daily quiet hours start',
        quietToLabel: 'Daily quiet hours end',
        quietSnoozeUntil: (time) => 'Paused until ' + time,
        quietSnoozePick: 'Pause…',
        quietSnooze30: '30 minutes',
        quietSnooze60: '1 hour',
        quietSnooze240: '4 hours',
        quietSnoozeMorning: 'Until tomorrow 08:00',
        quietResume: 'Resume',
        quietEqual: 'Same start and end; no quiet time.',
        doneTitle: 'This turn is done',
        approvalTitle: 'Approval needed',
        questionTitle: 'Answer needed',
        attentionTitle: 'Confirmation needed',
      },
    }

    const legacyEnabled = readFlag(LEGACY_ENABLED_KEY, true)
    const settings = {
      soundEnabled: readFlag(SOUND_ENABLED_KEY, legacyEnabled),
      notifyEnabled: readFlag(NOTIFY_ENABLED_KEY, legacyEnabled),
      notifySeconds: readChoice(NOTIFY_DWELL_KEY, NOTIFY_DWELL_CHOICES, NOTIFY_DWELL_DEFAULT),
      escalateVolume: readFlag(VOLUME_KEY, true),
      repeatEnabled: readFlag(REPEAT_ENABLED_KEY, true),
      repeatInterval: readChoice(REPEAT_INTERVAL_KEY, REPEAT_INTERVAL_CHOICES, REPEAT_INTERVAL_DEFAULT),
      repeatCount: readChoice(REPEAT_COUNT_KEY, REPEAT_COUNT_CHOICES, REPEAT_COUNT_DEFAULT),
      quietDaily: readFlag(QUIET_KEY, false),
      quietFrom: readMinuteOfDay(QUIET_FROM_KEY, QUIET_FROM_DEFAULT),
      quietTo: readMinuteOfDay(QUIET_TO_KEY, QUIET_TO_DEFAULT),
      snoozeUntil: readSnooze(SNOOZE_KEY),
    }
    /** One decoded sound per slot; an absent buffer means the synthesized chime. */
    const sounds = {}
    for (const slot of SOUND_SLOTS) {
      sounds[slot] = { buffer: undefined, name: '', gain: 1, blob: undefined, start: 0, length: 0 }
    }
    const soundWatchers = new Set()
    const copyWatchers = new Set()
    /** Re-render hooks for the two places the same preferences render. */
    const uiWatchers = new Set()
    /** sessionId -> { kind, key, since, repeats, timer }, one chased reminder per Session. */
    const chases = new Map()
    /** tag -> { notification, timer }: system notifications this page is holding on screen. */
    const activeNotifications = new Map()
    let copy = COPY.en
    let hostContext
    let statusSource
    let audio
    let playing
    let permissionAttempts = 0
    let lastChimeAt = 0
    let quietTimer
    let clipSaveTimer

    function readFlag(key, fallback) {
      try {
        const raw = window.localStorage.getItem(key)
        return raw === null ? fallback : raw === '1'
      } catch (_error) {
        return fallback
      }
    }

    function readValue(key) {
      try {
        return window.localStorage.getItem(key)
      } catch (_error) {
        return null
      }
    }

    function writeValue(key, value) {
      try {
        window.localStorage.setItem(key, String(value))
      } catch (_error) {
        /* A blocked storage write only costs the preference across reloads. */
      }
    }

    /** A stored value that must be one of the choices the UI offers. */
    function readChoice(key, choices, fallback) {
      const raw = readValue(key)
      if (raw === null) return fallback
      const value = Number(raw)
      return choices.includes(value) ? value : fallback
    }

    /** A clock position, as minutes after midnight. */
    function readMinuteOfDay(key, fallback) {
      const raw = readValue(key)
      if (raw === null) return fallback
      const value = Number(raw)
      if (!Number.isFinite(value) || value < 0 || value >= 24 * 60) return fallback
      return Math.round(value)
    }

    /** A pause that has already ended is no pause at all. */
    function readSnooze(key) {
      const raw = readValue(key)
      const value = raw === null ? 0 : Number(raw)
      if (!Number.isFinite(value) || value <= Date.now()) return 0
      return value
    }

    function writeFlag(key, value) {
      try {
        window.localStorage.setItem(key, value ? '1' : '0')
      } catch (_error) {
        /* A blocked storage write only costs the preference across reloads. */
      }
    }

    /** The active locale id lives on `LocaleSnapshot.active`. */
    function copyFor(ctx) {
      let id = ''
      try {
        const locale = ctx && typeof ctx.get === 'function' ? ctx.get('locale') : undefined
        if (locale && typeof locale.getLocale === 'function') {
          const snapshot = locale.getLocale()
          const value = snapshot && snapshot.active
          if (typeof value === 'string') id = value.toLowerCase()
        }
      } catch (_error) {
        id = ''
      }
      if (id === '') {
        // The service may not be live yet on a cold start; the runtime keeps
        // `<html lang>` in step with the active locale, so read that instead.
        try {
          const lang = document.documentElement && document.documentElement.lang
          if (typeof lang === 'string') id = lang.toLowerCase()
        } catch (_error) {
          id = ''
        }
      }
      // Only Chinese has its own table; every other locale reads English.
      return id.indexOf('zh') === 0 ? COPY.zh : COPY.en
    }

    function notifyCopy() {
      copyWatchers.forEach((watcher) => {
        try {
          watcher()
        } catch (_error) {
          /* One listener's failure must not stop the others. */
        }
      })
    }

    function shortId(sessionId) {
      return typeof sessionId === 'string' ? sessionId.slice(-6) : ''
    }

    /** At least one reminder channel is on. */
    function anyChannelOn() {
      return settings.soundEnabled || settings.notifyEnabled
    }

    /** The reminder exists for the case where the user is not looking at the app. */
    function worthCallingAway() {
      try {
        return document.hidden || !document.hasFocus()
      } catch (_error) {
        return true
      }
    }

    /** The Session the main view holds — DSH clears its unread flag for that one. */
    function isMainView(sessionId) {
      const row = sessionRow(sessionId)
      const retained = row && row.retainedBy
      if (!retained || typeof retained !== 'object') return false
      return (retained.mainView ?? 0) > 0
    }

    /**
     * Ring when the window is away, or when the reminder belongs to a Session the
     * user is not reading: staying inside the app on another conversation must not
     * silence a finished or waiting Session.
     */
    function shouldRemind(sessionId) {
      if (!anyChannelOn()) return false
      if (worthCallingAway()) return true
      return !isMainView(sessionId)
    }

    /* ------------------------------------------------------------------ quiet hours */

    function minuteLabel(minutes) {
      const hours = Math.floor(minutes / 60)
      const rest = minutes % 60
      return (hours < 10 ? '0' : '') + hours + ':' + (rest < 10 ? '0' : '') + rest
    }

    function clockLabel(instant) {
      return minuteLabel(minuteOfDayAt(instant))
    }

    function minuteOfDayAt(instant) {
      const date = new Date(instant)
      return date.getHours() * 60 + date.getMinutes()
    }

    function timeLabelAt(instant) {
      return minuteLabel(minuteOfDayAt(instant))
    }

    function quietAt(now) {
      if (settings.snoozeUntil > now) return true
      if (!settings.quietDaily || settings.quietFrom === settings.quietTo) return false
      const minute = minuteOfDayAt(now)
      return settings.quietFrom < settings.quietTo
        ? minute >= settings.quietFrom && minute < settings.quietTo
        : minute >= settings.quietFrom || minute < settings.quietTo
    }

    function quietNow() {
      try {
        return quietAt(Date.now())
      } catch (_error) {
        return false
      }
    }

    /** The instant the current quiet stretch ends, or 0 when none is running. */
    function quietEnd(now) {
      if (settings.snoozeUntil > now) return settings.snoozeUntil
      if (!settings.quietDaily || settings.quietFrom === settings.quietTo) return 0
      const minute = minuteOfDayAt(now)
      const inside = settings.quietFrom < settings.quietTo
        ? minute >= settings.quietFrom && minute < settings.quietTo
        : minute >= settings.quietFrom || minute < settings.quietTo
      if (!inside) return 0
      const end = new Date(now)
      if (settings.quietFrom > settings.quietTo && minute >= settings.quietFrom) {
        end.setDate(end.getDate() + 1)
      }
      end.setHours(0, 0, 0, 0)
      end.setMinutes(settings.quietTo)
      return end.getTime()
    }

    /** Tomorrow's 08:00: the natural end of a "do not wake me" pause. */
    function nextMorning() {
      const target = new Date(Date.now())
      target.setHours(SNOOZE_MORNING_HOUR, 0, 0, 0)
      if (target.getTime() <= Date.now()) target.setDate(target.getDate() + 1)
      return target.getTime()
    }

    function clearQuietWatch() {
      if (quietTimer === undefined) return
      try {
        clearTimeout(quietTimer)
      } catch (_error) {
        /* A timer that already fired needs no clear. */
      }
      quietTimer = undefined
    }

    /**
     * When the quiet time ends, the reminders that were waiting through it must not
     * wait out a full gap. Their wakes already hold at the first repeat interval while they
     * cannot ring, so this watchdog only needs to re-arm itself between windows; a
     * restart here would ring a second time on top of the first post-quiet wake.
     */
    function scheduleQuietWatch() {
      clearQuietWatch()
      const now = Date.now()
      const end = quietEnd(now)
      if (end <= now) return
      quietTimer = setTimeout(() => {
        quietTimer = undefined
        scheduleQuietWatch()
      }, Math.min(end - now + 500, 6 * 60 * 60 * 1000))
    }

    function audioContext() {
      if (audio !== undefined && audio !== null && audio.state !== 'closed') return audio
      // A closed context (for example after the bundled client was reloaded) can
      // never play again; drop it and build a fresh one instead of staying silent.
      audio = undefined
      const Ctor = window.AudioContext || window.webkitAudioContext
      if (typeof Ctor !== 'function') {
        audio = null
        return audio
      }
      try {
        audio = new Ctor()
      } catch (_error) {
        audio = null
      }
      return audio
    }

    /** Chromium starts a context suspended until a real user gesture arrives. */
    function unlockAudio() {
      const context = audioContext()
      if (context && context.state === 'suspended') {
        const resumed = context.resume()
        if (resumed && typeof resumed.catch === 'function') resumed.catch(() => {})
      }
    }

    function tone(context, frequency, startAt, duration, peak) {
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, startAt)
      gain.gain.setValueAtTime(0.0001, startAt)
      gain.gain.exponentialRampToValueAtTime(peak, startAt + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, startAt + duration)
      oscillator.connect(gain).connect(context.destination)
      oscillator.start(startAt)
      oscillator.stop(startAt + duration + 0.02)
    }

    /** A rising pair for a finished turn, a more insistent triple for a wait. */
    function playSynth(context, slot, volume) {
      const gain = typeof volume === 'number' && volume > 0 ? volume : 1
      const at = context.currentTime + 0.02
      if (slot === 'approval') {
        tone(context, 1046.5, at, 0.16, 0.16 * gain)
        tone(context, 784, at + 0.14, 0.24, 0.16 * gain)
        tone(context, 1046.5, at + 0.3, 0.2, 0.12 * gain)
        return
      }
      if (slot === 'question') {
        tone(context, 880, at, 0.18, 0.14 * gain)
        tone(context, 1174.7, at + 0.16, 0.26, 0.12 * gain)
        return
      }
      tone(context, 659.25, at, 0.18, 0.14 * gain)
      tone(context, 987.77, at + 0.16, 0.3, 0.12 * gain)
    }

    /** One replacement at a time: a new reminder must not stack on the previous. */
    function stopPlaying() {
      const current = playing
      playing = undefined
      if (current === undefined) return
      try {
        current.stop()
      } catch (_error) {
        /* An already ended source refuses a second stop. */
      }
    }

    /** The stored playback window, kept inside the decoded buffer. */
    function clipFor(buffer, start, length) {
      const duration = buffer && typeof buffer.duration === 'number' && buffer.duration > 0
        ? buffer.duration
        : 0
      if (!(duration > 0)) return { start: 0, length: 0 }
      const longest = Math.min(duration, SOUND_MAX_SECONDS)
      const shortest = Math.min(SOUND_MIN_SECONDS, longest)
      const safeLength = Number.isFinite(length)
        ? Math.min(longest, Math.max(shortest, length))
        : longest
      const latestStart = Math.max(0, duration - safeLength)
      const safeStart = Number.isFinite(start)
        ? Math.min(latestStart, Math.max(0, start))
        : 0
      return { start: safeStart, length: safeLength }
    }

    /** Play one slot's replacement; false when it holds none or cannot run. */
    function playSample(context, slot, volume) {
      const entry = sounds[slot]
      if (!entry || !entry.buffer) return false
      const factor = typeof volume === 'number' && volume > 0 ? volume : 1
      try {
        stopPlaying()
        const source = context.createBufferSource()
        const gain = context.createGain()
        gain.gain.value = Math.min(1, entry.gain * factor)
        source.buffer = entry.buffer
        source.connect(gain).connect(context.destination)
        source.onended = () => {
          if (playing === source) playing = undefined
        }
        const clip = clipFor(entry.buffer, entry.start, entry.length)
        if (clip.length > 0) source.start(0, clip.start, clip.length)
        else source.start()
        playing = source
        return true
      } catch (_error) {
        stopPlaying()
        return false
      }
    }

    /** Every waiting interaction shares the approval slot; only a finish differs. */
    function slotOf(kind) {
      if (kind === 'done') return 'done'
      if (kind === 'question') return 'question'
      return 'approval'
    }

    /**
     * Play one slot; false when nothing audible could start (no context, blocked
     * context, or a failed audio graph), so the caller can fall back to the
     * system notification's own sound.
     */
    function playSlot(slot, volume) {
      const context = audioContext()
      if (!context) return false
      unlockAudio()
      // A suspended context schedules tones nobody hears; let the OS beep instead.
      if (context.state !== 'running') return false
      const factor = typeof volume === 'number' && volume > 0 ? volume : 1
      if (playSample(context, slot, factor)) return true
      try {
        playSynth(context, slot, factor)
        return true
      } catch (error) {
        // A broken audio graph must never take the notification down with it.
        console.error('[dsh-harness-orb] chime playback failed', error)
        stopPlaying()
        return false
      }
    }

    function playChime(kind, volume) {
      const now = Date.now()
      if (now - lastChimeAt < CHIME_GAP_MS) return false
      lastChimeAt = now
      return playSlot(slotOf(kind), volume)
    }

    /** Repeat reminders get louder when the user asks for it; the first never does. */
    function volumeFor(stage) {
      if (!settings.escalateVolume) return 1
      const index = Math.min(stage, VOLUME_STEPS.length - 1)
      const factor = VOLUME_STEPS[index]
      return factor === undefined ? 1 : factor
    }

    /** A deliberate preview always speaks, whether or not reminders are on. */
    function previewSlot(slot, volume) {
      lastChimeAt = 0
      playSlot(slot, volume)
    }

    function notificationPermission() {
      if (typeof window.Notification !== 'function') return 'unsupported'
      return window.Notification.permission
    }

    /** Ask from a user gesture; resolves with the permission state that applies afterwards. */
    function askNotificationPermission() {
      if (notificationPermission() !== 'default') return Promise.resolve(notificationPermission())
      try {
        const pending = window.Notification.requestPermission()
        if (pending && typeof pending.then === 'function') {
          return pending.then(() => notificationPermission(), () => notificationPermission())
        }
      } catch (_error) {
        /* Fall through with whatever the current permission state is. */
      }
      return Promise.resolve(notificationPermission())
    }

    /**
     * Ask on a gesture only while the notification channel is on, and give up after a couple
     * of dismissals instead of re-opening the prompt on every later click.
     */
    function requestNotificationPermission() {
      if (!settings.notifyEnabled) return
      if (notificationPermission() !== 'default') return
      if (permissionAttempts >= PERMISSION_ATTEMPTS) return
      permissionAttempts += 1
      try {
        const pending = window.Notification.requestPermission()
        if (pending && typeof pending.catch === 'function') pending.catch(() => {})
      } catch (_error) {
        permissionAttempts = PERMISSION_ATTEMPTS
      }
    }

    /**
     * The notification icon is a package asset: `require.asset` resolves the
     * bundled reference, and the relative form still works on a carrier without it.
     */
    function notificationIconUrl() {
      let reference = NOTIFY_ICON_REFERENCE
      try {
        if (typeof require === 'function' && typeof require.asset === 'function') {
          reference = require.asset(NOTIFY_ICON_REFERENCE)
        }
      } catch (_error) {
        /* Keep the document-relative reference. */
      }
      try {
        return new URL(reference, document.baseURI).href
      } catch (_error) {
        return ''
      }
    }

    /** Drop our bookkeeping for one notification and cancel its dismissal timer. */
    function forgetNotification(tag, notification) {
      const active = activeNotifications.get(tag)
      if (!active || active.notification !== notification) return
      activeNotifications.delete(tag)
      if (active.timer) clearTimeout(active.timer)
    }

    /**
     * Keep one toast up for the configured dwell. `requireInteraction` stops the
     * OS dismissing it before that; the timer is what actually closes it.
     */
    function holdNotification(tag, notification) {
      const previous = activeNotifications.get(tag)
      if (previous && previous.timer) clearTimeout(previous.timer)
      activeNotifications.delete(tag)
      const timer = setTimeout(() => {
        forgetNotification(tag, notification)
        try {
          notification.close()
        } catch (_error) {
          /* The toast may already be gone. */
        }
      }, Math.max(1, settings.notifySeconds) * 1000)
      activeNotifications.set(tag, { notification, timer })
      notification.onclose = () => forgetNotification(tag, notification)
    }

    /** Dismiss every toast this page still holds; used when notifications switch off or unload. */
    function closeActiveNotifications() {
      for (const active of activeNotifications.values()) {
        if (active.timer) clearTimeout(active.timer)
        try {
          active.notification.close()
        } catch (_error) {
          /* The toast may already be gone. */
        }
      }
      activeNotifications.clear()
    }

    /**
     * Ask the Host to raise DSH Desktop. Page JavaScript cannot restore a
     * minimized window; the Host endpoint uses DSH's single-instance activation.
     */
    function requestDesktopFocus() {
      try {
        if (!window.dshDesktop || typeof window.fetch !== 'function') return
        // Nothing to restore while the page is visible and already focused.
        if (!document.hidden && document.hasFocus()) return
        const pending = window.fetch('/dsh-harness-orb/focus', {
          method: 'POST',
          headers: { 'x-dsh-harness-orb': 'focus' },
          cache: 'no-store',
        })
        if (pending && typeof pending.catch === 'function') pending.catch(() => {})
      } catch (_error) {
        /* window.focus() below still runs. */
      }
    }

    function showNotification(title, body, onClick, tag, chimePlayed) {
      if (notificationPermission() !== 'granted') return false
      try {
        // Our own chime is the sound; when it could not start (no audio graph,
        // blocked before the first gesture, muted device) fall back to the system
        // notification's own sound instead of a silent toast. Sound reminders
        // switched off keep the toast silent.
        const silent = !settings.soundEnabled || chimePlayed === true
        const options = {
          body,
          tag,
          silent,
          // The OS default is too short to be configurable; our timer closes it.
          requireInteraction: true,
        }
        const icon = notificationIconUrl()
        if (icon) options.icon = icon
        const notification = new window.Notification(title, options)
        holdNotification(tag, notification)
        if (typeof onClick === 'function') {
          notification.onclick = () => {
            try {
              requestDesktopFocus()
              window.focus()
              onClick()
            } finally {
              forgetNotification(tag, notification)
              try {
                notification.close()
              } catch (_error) {
                /* The toast may already be gone. */
              }
            }
          }
        }
        return true
      } catch (_error) {
        return false
      }
    }

    /** Bring the session the reminder is about back into view. */
    function revealSession(sessionId) {
      if (typeof sessionId !== 'string' || sessionId === '') return
      try {
        const uiWorkspace = hostContext && hostContext.get('uiWorkspace')
        if (uiWorkspace && typeof uiWorkspace.openSession === 'function') {
          uiWorkspace.openSession(sessionId)
        }
      } catch (_error) {
        /* Focusing the window is still useful without navigation. */
      }
    }

    /**
     * Windows refuses a toast identifier longer than 64 UTF-16 units. DSH 0.3
     * session ids are 44 units (the `session-` prefix plus a UUID), so the old
     * prefix + kind + full id tag was 65+ units and every real reminder failed to
     * become a toast, while the short test tag still worked. A stable 16-hex
     * fingerprint keeps the tag (at most 42 units) unique per session and kind.
     */
    function notificationTag(kind, sessionId) {
      const text = typeof sessionId === 'string' ? sessionId : String(sessionId)
      let first = 0x811c9dc5
      let second = 0x9e3779b9
      for (let index = 0; index < text.length; index += 1) {
        const code = text.charCodeAt(index)
        first = Math.imul(first ^ code, 0x01000193)
        second = Math.imul(second ^ code, 0x5bd1e995)
        second ^= second >>> 15
      }
      const fingerprint = (first >>> 0).toString(16).padStart(8, '0')
        + (second >>> 0).toString(16).padStart(8, '0')
      return NOTIFICATION_TAG + ':' + kind + ':' + fingerprint
    }

    /** Catalog rows carry the host-side title and the subagent origin. */
    function sessionList() {
      try {
        const sessions = hostContext && hostContext.get('sessions')
        const list = sessions && sessions.list
        const snapshot = list && typeof list.getSnapshot === 'function' ? list.getSnapshot() : undefined
        return snapshot && snapshot.byId ? snapshot : undefined
      } catch (_error) {
        return undefined
      }
    }

    function sessionRow(sessionId) {
      const list = sessionList()
      return list ? list.byId[sessionId] : undefined
    }

    function sessionLabel(sessionId) {
      const row = sessionRow(sessionId)
      const title = row && typeof row.displayTitle === 'string' ? row.displayTitle.trim() : ''
      return title === '' ? '#' + shortId(sessionId) : title
    }

    /** Width of a string in half-width cells, the unit the notification budget uses. */
    function textWidth(text) {
      let width = 0
      for (const char of text) width += WIDE_CHARACTER.test(char) ? 2 : 1
      return width
    }

    /** The Workspace title that owns a Session, when the Client has the list. */
    function workspaceTitleFor(sessionId) {
      try {
        const workspaces = hostContext && hostContext.get('workspaces')
        const list = workspaces && workspaces.list
        const snapshot = list && typeof list.getSnapshot === 'function' ? list.getSnapshot() : undefined
        const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
        for (const workspace of items) {
          if (!workspace || !Array.isArray(workspace.sessionIds) || workspace.sessionIds.indexOf(sessionId) < 0) continue
          const title = typeof workspace.title === 'string' ? workspace.title.trim() : ''
          if (title === '') continue
          return title === DEFAULT_WORKSPACE_TITLE ? copy.defaultWorkspace : title
        }
      } catch (_error) {
        /* The Workspace list is optional; fall back to the session name alone. */
      }
      return ''
    }

    /**
     * The first body line: `workspace · 会话：name` when it fits the width budget,
     * otherwise just `会话：name`. The session title itself is never truncated.
     */
    function notificationSubject(sessionId) {
      const session = sessionLabel(sessionId)
      const workspace = workspaceTitleFor(sessionId)
      const labelled = copy.sessionPrefix + session
      if (workspace === '') return labelled
      const combined = workspace + ' · ' + labelled
      return textWidth(combined) <= NOTIFICATION_SUBJECT_MAX_WIDTH ? combined : labelled
    }

    /** A subagent row, or a row the sidebar does not list, cannot be returned to. */
    function notifiable(sessionId) {
      const list = sessionList()
      if (!list) return true
      const row = list.byId[sessionId]
      if (row && row.origin === 'subagent') return false
      if (list.phase === 'ready' && Array.isArray(list.ids) && list.ids.indexOf(sessionId) < 0) return false
      return true
    }

    /** `note` is the optional second body line: the repeat label and elapsed time. */
    function deliver(kind, sessionId, note, volume) {
      if (!anyChannelOn()) return
      if (!shouldRemind(sessionId)) {
        noteReminder(kind, 'viewing')
        return
      }
      if (quietNow()) {
        noteReminder(kind, 'quiet')
        return
      }
      let chimePlayed = false
      if (settings.soundEnabled) {
        try {
          chimePlayed = playChime(kind, volume) === true
        } catch (error) {
          // The system notification is the reminder that still works without audio.
          console.error('[dsh-harness-orb] chime failed', error)
        }
      }
      const subject = notificationSubject(sessionId)
      const reveal = () => revealSession(sessionId)
      const tag = notificationTag(kind, sessionId)
      const suffix = typeof note === 'string' ? note.trim() : ''
      const body = suffix === '' ? subject : subject + '\n' + suffix
      const title = kind === 'approval'
        ? copy.approvalTitle
        : kind === 'question'
          ? copy.questionTitle
          : kind === 'attention'
            ? copy.attentionTitle
            : copy.doneTitle
      const shown = settings.notifyEnabled
        ? showNotification(title, body, reveal, tag, chimePlayed)
        : false
      if (settings.soundEnabled && settings.notifyEnabled) {
        if (chimePlayed && shown) noteReminder(kind, 'rang')
        else if (chimePlayed) noteReminder(kind, 'rangOnly')
        else if (shown) noteReminder(kind, 'system')
        else noteReminder(kind, 'failed')
      } else if (settings.notifyEnabled) {
        noteReminder(kind, shown ? 'notified' : 'notifyOnlyFailed')
      } else {
        noteReminder(kind, chimePlayed ? 'soundOnly' : 'soundOnlyFailed')
      }
    }

    function noteReminder(kind, outcome) {
      try {
        console.info('[dsh-harness-orb] ' + copy.lastReminderPrefix + ' '
          + clockLabel(Date.now()) + ' · ' + copy.lastReminderKind(kind) + ' · '
          + copy.lastReminderOutcome(outcome))
      } catch (_error) {
        /* Logging is best-effort and must not affect delivery. */
      }
    }

    function kindOf(interaction) {
      const kind = interaction && typeof interaction.kind === 'string' ? interaction.kind.toLowerCase() : ''
      if (kind.indexOf('approv') >= 0) return 'approval'
      if (kind.indexOf('question') >= 0 || kind.indexOf('ask') >= 0) return 'question'
      return 'attention'
    }

    /* ------------------------------------------------------------------- repeats */

    function forgetChase(sessionId) {
      const record = chases.get(sessionId)
      if (record === undefined) return
      chases.delete(sessionId)
      if (record.timer !== undefined) {
        try {
          clearTimeout(record.timer)
        } catch (_error) {
          /* A timer that already fired needs no clear. */
        }
      }
    }

    function forgetAllChases() {
      for (const sessionId of [...chases.keys()]) forgetChase(sessionId)
    }

    function repeatDelay() {
      return settings.repeatInterval * 1000
    }

    /** Whatever still waits on this Session, read fresh at wake-up time. */
    function liveReminder(record, sessionId) {
      if (!statusSource) return undefined
      let status
      try {
        const snapshot = statusSource.getSnapshot()
        status = snapshot && typeof snapshot.get === 'function' ? snapshot.get(sessionId) : undefined
      } catch (_error) {
        status = undefined
      }
      if (!status) return undefined
      if (record.kind === 'done') {
        if (status.running === true || status.completionUnread !== true) return undefined
        return { kind: 'done' }
      }
      const pending = status.pendingInteraction
      if (!pending || pending.key !== record.key) return undefined
      return { kind: kindOf(pending), pending }
    }

    /** A repeat says how long it has waited, so a late notification explains itself. */
    function repeatNote(record) {
      const seconds = Math.max(1, Math.round((Date.now() - record.since) / 1000))
      const elapsed = seconds < 60
        ? copy.waitingForSeconds(seconds)
        : copy.waitingFor(Math.round(seconds / 60))
      return copy.repeatAgain + ' · ' + elapsed
    }

    /**
     * Chase one unhandled reminder: re-read the live status at each wake, ring only
     * while the window is away, then arm the next gap. The chain itself runs whether
     * or not the window is in front, so a reminder the user has already seen in the
     * sidebar still rings once they walk away.
     */
    function armChase(sessionId, record) {
      const timer = setTimeout(() => {
        const current = chases.get(sessionId)
        if (current !== record) return
        if (!settings.repeatEnabled || !anyChannelOn() || !notifiable(sessionId)) {
          forgetChase(sessionId)
          return
        }
        if (current.repeats >= settings.repeatCount) {
          forgetChase(sessionId)
          return
        }
        const live = liveReminder(current, sessionId)
        if (!live) {
          forgetChase(sessionId)
          return
        }
        // A wake that cannot ring (window in front, or quiet hours) must not
        // consume one of the limited repeats. Keep the chain armed until a wake
        // can actually make noise.
        if (!shouldRemind(sessionId) || quietNow()) {
          armChase(sessionId, current)
          return
        }
        deliver(live.kind, sessionId, repeatNote(current), volumeFor(current.repeats + 1))
        current.repeats += 1
        if (current.repeats < settings.repeatCount) armChase(sessionId, current)
        else forgetChase(sessionId)
      }, repeatDelay())
      record.timer = timer
      chases.set(sessionId, record)
    }

    /** Start, or refresh, the chase for the one reminder a Session currently has. */
    function track(sessionId, kind, pending) {
      if (!settings.repeatEnabled) {
        forgetChase(sessionId)
        return
      }
      const key = kind === 'done' ? '' : ((pending && pending.key) || '')
      const existing = chases.get(sessionId)
      if (existing !== undefined && existing.kind === kind && existing.key === key) return
      forgetChase(sessionId)
      const record = { kind, key, since: Date.now(), repeats: 0, timer: undefined }
      armChase(sessionId, record)
    }

    /**
     * Re-arm from the full fixed interval without touching the number of repeats
     * already used. Focus or visibility changes must not extend the repeat count.
     */
    function restartChases() {
      if (!settings.repeatEnabled) return
      for (const sessionId of [...chases.keys()]) {
        const record = chases.get(sessionId)
        if (record.timer !== undefined) {
          try {
            clearTimeout(record.timer)
          } catch (_error) {
            /* A timer that already fired needs no clear. */
          }
          record.timer = undefined
        }
        armChase(sessionId, record)
      }
    }

    /**
     * A page that opens onto a reminder that was already waiting — a reload, an app
     * restart — takes it over instead of ignoring it: an unfinished turn (unread in
     * the sidebar) and an unanswered request are both chased again, and a window
     * that opens in the background hears them at once. Without this, closing the
     * app mid-approval or mid-unread would silence that reminder for good.
     */
    function adoptPending(snapshot) {
      if (!settings.repeatEnabled || !anyChannelOn()) return
      if (!snapshot || typeof snapshot.forEach !== 'function') return
      snapshot.forEach((status, sessionId) => {
        if (!status || !notifiable(sessionId)) return
        const pending = status.pendingInteraction
        if (pending && typeof pending.key === 'string') {
          track(sessionId, kindOf(pending), pending)
          deliver(kindOf(pending), sessionId)
          return
        }
        if (status.running !== true && status.completionUnread === true) {
          track(sessionId, 'done', undefined)
          deliver('done', sessionId)
        }
      })
    }

    /**
     * Fire on the edges of the status projection, never on a steady state.
     * `completionUnread` alone cannot cover the session the main view holds —
     * the app clears it there — so the running edge is what catches a turn that
     * ended while the window was minimized.
     */
    function remind(before, after) {
      if (!anyChannelOn()) return
      if (!after || typeof after.forEach !== 'function') return
      if (before && typeof before.forEach === 'function') {
        before.forEach((_status, sessionId) => {
          const still = typeof after.has === 'function' && after.has(sessionId)
          if (!still) forgetChase(sessionId)
        })
      }
      after.forEach((status, sessionId) => {
        if (!status) return
        const prior = before && typeof before.get === 'function' ? before.get(sessionId) : undefined
        const pending = status.pendingInteraction
        const priorPending = prior && prior.pendingInteraction
        if (pending) {
          if (!notifiable(sessionId)) return
          if (!priorPending || priorPending.key !== pending.key) {
            const kind = kindOf(pending)
            track(sessionId, kind, pending)
            deliver(kind, sessionId)
          }
          return
        }
        if (priorPending !== undefined) {
          // Answered or withdrawn: nothing left to chase, and no finish either.
          forgetChase(sessionId)
          return
        }
        if (!notifiable(sessionId)) return
        const finished = prior !== undefined && prior.running === true && status.running === false
        const unread = status.completionUnread === true
        const becameUnread = unread && !(prior !== undefined && prior.completionUnread === true)
        if (finished || becameUnread) {
          deliver('done', sessionId)
          // The main view clears `completionUnread` for its own Session, so only a
          // sidebar-unread finish can be chased: nothing marks a viewed one handled.
          if (unread) track(sessionId, 'done', undefined)
          return
        }
        if (!unread) forgetChase(sessionId)
      })
    }

    /**
     * Follow the session status table: `uiSession.sessionStatus` on DSH 0.3+, a
     * property of `uiSession` on older releases, either of which may arrive after
     * this plugin applied. Started from apply() directly rather than from an
     * effect: on one DSH build the effect callback never ran, which silently
     * disabled every reminder. Returns a stop function; a new watcher replaces the
     * previous one so a re-applied bundle cannot subscribe twice.
     */
    let stopStatusWatch
    function watchSessionStatus(ctx) {
      if (typeof stopStatusWatch === 'function') {
        try { stopStatusWatch() } catch (_error) { /* previous watcher already stopped */ }
      }
      let disposed = false
      let attached
      let stop
      let retry
      /**
       * `ctx.get` reads a service without an inject requirement, which is what the
       * dotted service needs; the property is the shape older releases expose.
       */
      const resolveSource = () => {
        let source
        try { source = ctx.get('uiSession.sessionStatus') } catch (_error) { source = undefined }
        if (source === undefined || source === null) {
          try {
            const manager = ctx.get('uiSession')
            source = manager && manager.sessionStatus
          } catch (_error) {
            source = undefined
          }
        }
        return source
      }
      const attach = () => {
        if (disposed || attached !== undefined) return
        const source = resolveSource()
        if (!source || typeof source.getSnapshot !== 'function' || typeof source.subscribe !== 'function') return
        let initial
        try {
          initial = source.getSnapshot()
        } catch (_error) {
          return
        }
        if (initial === undefined) return
        let previous = initial
        const changed = () => {
          try {
            const next = source.getSnapshot()
            remind(previous, next)
            previous = next
          } catch (error) {
            console.error('[dsh-harness-orb] session status handling failed', error)
          }
        }
        let off
        try {
          off = source.subscribe(changed)
        } catch (_error) {
          return
        }
        attached = source
        statusSource = source
        stop = typeof off === 'function' ? off : undefined
        try {
          adoptPending(initial)
        } catch (error) {
          console.error('[dsh-harness-orb] pending reminders could not be adopted', error)
        }
      }
      const schedule = () => {
        if (disposed || attached !== undefined) return
        retry = setTimeout(() => {
          attach()
          schedule()
        }, 500)
      }
      const stopWatcher = () => {
        disposed = true
        if (retry !== undefined) {
          try { clearTimeout(retry) } catch (_error) { /* already fired */ }
          retry = undefined
        }
        if (typeof stop === 'function') {
          try { stop() } catch (_error) { /* already released */ }
          stop = undefined
        }
        statusSource = undefined
        forgetAllChases()
        if (stopStatusWatch === stopWatcher) stopStatusWatch = undefined
      }
      stopStatusWatch = stopWatcher
      attach()
      schedule()
      return stopWatcher
    }

    /* ------------------------------------------------------------------ sound storage */

    function indexedDb() {
      return new Promise((resolve, reject) => {
        const factory = window.indexedDB
        if (!factory) {
          reject(new Error('indexedDB unavailable'))
          return
        }
        let request
        try {
          request = factory.open(SOUND_DB, 1)
        } catch (error) {
          reject(error)
          return
        }
        request.onupgradeneeded = () => {
          const db = request.result
          if (!db.objectStoreNames.contains(SOUND_STORE)) db.createObjectStore(SOUND_STORE)
        }
        request.onsuccess = () => resolve(request.result)
        request.onerror = () => reject(request.error)
      })
    }

    function soundStore(mode, run) {
      return indexedDb().then((db) => new Promise((resolve, reject) => {
        let transaction
        try {
          transaction = db.transaction(SOUND_STORE, mode)
        } catch (error) {
          db.close()
          reject(error)
          return
        }
        const request = run(transaction.objectStore(SOUND_STORE))
        transaction.oncomplete = () => {
          db.close()
          resolve(request ? request.result : undefined)
        }
        transaction.onerror = () => {
          db.close()
          reject(transaction.error || (request && request.error) || new Error('sound store failed'))
        }
        transaction.onabort = () => {
          db.close()
          reject(transaction.error || new Error('sound store aborted'))
        }
      }))
    }

    function decodeSound(blob) {
      const context = audioContext()
      if (!context || typeof context.decodeAudioData !== 'function') {
        return Promise.reject(new Error('no AudioContext to decode with'))
      }
      return blob.arrayBuffer().then((data) => new Promise((resolve, reject) => {
        let settled = false
        const ok = (buffer) => { if (!settled) { settled = true; resolve(buffer) } }
        const fail = (error) => { if (!settled) { settled = true; reject(error || new Error('decode failed')) } }
        try {
          const pending = context.decodeAudioData(data, ok, fail)
          if (pending && typeof pending.then === 'function') pending.then(ok, fail)
        } catch (error) {
          fail(error)
        }
      }))
    }

    /**
     * Level a replacement against the synthesized chime, whose peaks sit near
     * 0.15: an arbitrary file must not be an order of magnitude louder.
     */
    function gainFor(buffer) {
      try {
        const data = buffer.getChannelData(0)
        let peak = 0
        for (let index = 0; index < data.length; index += 16) {
          const value = data[index] < 0 ? -data[index] : data[index]
          if (value > peak) peak = value
        }
        if (!(peak > 0)) return 1
        return Math.min(1, 0.32 / peak)
      } catch (_error) {
        return 1
      }
    }

    function setSoundSlot(slot, buffer, name, start, length, blob) {
      const entry = sounds[slot]
      if (!entry) return
      entry.buffer = buffer
      entry.name = name || ''
      entry.gain = buffer ? gainFor(buffer) : 1
      entry.blob = blob
      const clip = buffer ? clipFor(buffer, start, length) : { start: 0, length: 0 }
      entry.start = clip.start
      entry.length = clip.length
      soundWatchers.forEach((watcher) => {
        try {
          watcher()
        } catch (_error) {
          /* One listener's failure must not stop the others. */
        }
      })
    }

    /** Persist the chosen playback window together with the file it belongs to. */
    function persistClip(slot) {
      const entry = sounds[slot]
      if (!entry || !entry.blob) return
      soundStore('readwrite', store => store.put({
        blob: entry.blob,
        name: entry.name,
        start: entry.start,
        length: entry.length,
      }, slot)).catch(() => {})
    }

    /** Slider drags fire per pixel; one write after the drag settles is enough. */
    function scheduleClipSave(slot) {
      if (clipSaveTimer !== undefined) clearTimeout(clipSaveTimer)
      clipSaveTimer = setTimeout(() => {
        clipSaveTimer = undefined
        persistClip(slot)
      }, 500)
    }

    function watchSound(watcher) {
      soundWatchers.add(watcher)
      return () => { soundWatchers.delete(watcher) }
    }

    /** Read back every replacement stored by an earlier page load. */
    function loadStoredSounds() {
      return Promise.all(SOUND_SLOTS.map(slot => soundStore('readonly', store => store.get(slot))
        .then((saved) => {
          if (!saved || !saved.blob) return undefined
          return decodeSound(saved.blob).then((buffer) => {
            setSoundSlot(slot, buffer, saved.name, saved.start, saved.length, saved.blob)
          })
        })
        .catch(() => undefined)))
    }

    /* -------------------------------------------------------------------------- UI */

    /** Re-render when the page's locale changes, so the rows follow it live. */
    function useLocaleTick() {
      const [, tick] = React.useState(0)
      React.useEffect(() => {
        const watcher = () => tick(value => value + 1)
        copyWatchers.add(watcher)
        return () => { copyWatchers.delete(watcher) }
      }, [])
    }

    /**
     * Re-render when a preference changes, so the page view and its one-line
     * summary never disagree.
     */
    function useUiTick() {
      const [, tick] = React.useState(0)
      React.useEffect(() => {
        const watcher = () => tick(value => value + 1)
        uiWatchers.add(watcher)
        return () => { uiWatchers.delete(watcher) }
      }, [])
    }

    function notifyUi() {
      uiWatchers.forEach((watcher) => {
        try {
          watcher()
        } catch (_error) {
          /* One listener's failure must not stop the others. */
        }
      })
    }

    function Styles() {
      return h('style', null, STYLE)
    }

    /** The two channel switches, rendered on the bundle page. */
    function ReminderRow() {
      useLocaleTick()
      useUiTick()
      const soundOn = settings.soundEnabled
      const notifyOn = settings.notifyEnabled
      const adoptWaiting = () => {
        // A channel that comes back picks up still-waiting reminders, so an old
        // dot is not silently ignored after both channels were off.
        try {
          if (statusSource) adoptPending(statusSource.getSnapshot())
        } catch (_error) {
          /* A status source gone during the toggle only costs this adoption. */
        }
      }
      const toggleSound = () => {
        const wasOn = anyChannelOn()
        const next = !settings.soundEnabled
        settings.soundEnabled = next
        writeFlag(SOUND_ENABLED_KEY, next)
        notifyUi()
        unlockAudio()
        if (!next) {
          stopPlaying()
        } else {
          previewSlot('done')
        }
        if (!anyChannelOn()) forgetAllChases()
        else if (next && !wasOn) adoptWaiting()
      }
      const toggleNotify = () => {
        const wasOn = anyChannelOn()
        const next = !settings.notifyEnabled
        settings.notifyEnabled = next
        writeFlag(NOTIFY_ENABLED_KEY, next)
        notifyUi()
        if (!next) closeActiveNotifications()
        if (next) requestNotificationPermission()
        if (!anyChannelOn()) forgetAllChases()
        else if (next && !wasOn) adoptWaiting()
      }
      const hint = settings.notifyEnabled && notificationPermission() !== 'granted'
        ? ' ' + copy.notifyUnavailable
        : ''
      const channelSwitch = (key, label, checked, onClick) => h('span', {
        key,
        className: 'dsh-orb-channel',
      },
      h('span', { className: 'dsh-orb-action-label' }, label),
      h('button', {
        type: 'button',
        className: 'dsh-orb-switch',
        role: 'switch',
        'aria-checked': checked,
        'aria-label': label,
        onClick,
      }, h('span', { className: 'dsh-orb-knob' })))
      return h(React.Fragment, null,
        h(Styles, { key: 'style' }),
        h('div', { key: 'row', className: 'dsh-orb-row' },
          h('div', { key: 'text', className: 'dsh-orb-text' },
            h('div', { className: 'dsh-orb-title' }, copy.rowTitle),
            h('div', { className: 'dsh-orb-desc' }, copy.rowDescription + hint)),
          h('div', { key: 'channels', className: 'dsh-orb-actions' },
            channelSwitch('sound', copy.soundSwitch, soundOn, toggleSound),
            channelSwitch('notify', copy.notifySwitch, notifyOn, toggleNotify))))
    }

    /** Bundle page row: how long a system notification stays, plus a one-click test. */
    function NotifyRow() {
      useLocaleTick()
      useUiTick()
      const [status, setStatus] = React.useState(null)

      const changeDwell = (event) => {
        const next = Number(event.target.value)
        if (!NOTIFY_DWELL_CHOICES.includes(next)) return
        settings.notifySeconds = next
        writeValue(NOTIFY_DWELL_KEY, next)
        notifyUi()
      }

      const sendTest = () => {
        setStatus(null)
        askNotificationPermission().then((permission) => {
          if (permission !== 'granted') {
            setStatus({ text: copy.notifyBlocked, tone: 'error' })
            return
          }
          const shown = showNotification(copy.notifyTestTitle, copy.notifyTestBody, () => {}, notificationTag('test', 'test'), true)
          setStatus(shown
            ? { text: copy.notifySent, tone: 'info' }
            : { text: copy.notifyBlocked, tone: 'error' })
        })
      }

      return h('div', { className: 'dsh-orb-row' },
        h('div', { key: 'text', className: 'dsh-orb-text' },
          h('div', { className: 'dsh-orb-title' }, copy.notifyTitle),
          h('div', { className: 'dsh-orb-desc' }, copy.notifyDesc),
          status ? h('div', { className: 'dsh-orb-desc', 'data-tone': status.tone }, status.text) : null),
        h('div', { key: 'actions', className: 'dsh-orb-actions' },
          h('span', { key: 'dwell', className: 'dsh-orb-select-wrap' },
            h('select', {
              className: 'dsh-orb-select',
              value: String(settings.notifySeconds),
              'aria-label': copy.notifyDwellLabel,
              onChange: changeDwell,
            }, NOTIFY_DWELL_CHOICES.map(seconds => h('option', {
              key: seconds,
              value: String(seconds),
            }, copy.notifySeconds(seconds)))),
            chevron()),
          h('button', {
            key: 'test',
            type: 'button',
            className: 'dsh-orb-action',
            onClick: sendTest,
          }, copy.notifyTest)))
    }

    /** Bundle page row: one sound per state. */
    function SoundRow() {
      useLocaleTick()
      useUiTick()
      const [slot, setSlotId] = React.useState('done')
      const [status, setStatus] = React.useState(null)
      const louder = settings.escalateVolume
      const [, refresh] = React.useState(0)
      const fileRef = React.useRef(null)
      React.useEffect(() => watchSound(() => refresh(value => value + 1)), [])

      const entry = sounds[slot] || sounds.done
      const stateName = slot === 'done'
        ? copy.soundStateDone
        : slot === 'question' ? copy.soundStateQuestion : copy.soundStateApproval

      const choose = () => {
        const input = fileRef.current
        if (input && typeof input.click === 'function') input.click()
      }

      const toggleLouder = () => {
        const next = !settings.escalateVolume
        settings.escalateVolume = next
        writeFlag(VOLUME_KEY, next)
        notifyUi()
        unlockAudio()
        // Turning it on demonstrates the level the next repeat would use.
        if (next) previewSlot(slot, volumeFor(1))
      }

      const reset = () => {
        const target = slot
        setSoundSlot(target, undefined, '')
        soundStore('readwrite', store => store.delete(target))
          .then(
            () => setStatus({ text: copy.soundRemoved, tone: 'info' }),
            () => setStatus({ text: copy.soundDiskFailed, tone: 'error' }),
          )
      }

      const changeClip = (side) => (event) => {
        const value = Number(event.target.value)
        if (!Number.isFinite(value)) return
        const current = sounds[slot]
        if (!current || !current.buffer) return
        const clip = clipFor(current.buffer,
          side === 'start' ? value : current.start,
          side === 'length' ? value : current.length)
        current.start = clip.start
        current.length = clip.length
        scheduleClipSave(slot)
        notifyUi()
      }

      const previewClip = () => {
        unlockAudio()
        previewSlot(slot)
      }

      const playable = entry.buffer && typeof entry.buffer.duration === 'number' && entry.buffer.duration > 0
      const clipLengthMax = playable ? Math.min(entry.buffer.duration, SOUND_MAX_SECONDS) : SOUND_MAX_SECONDS
      const clipLengthMin = playable ? Math.min(SOUND_MIN_SECONDS, clipLengthMax) : SOUND_MIN_SECONDS
      const clipStartMax = playable ? Math.max(0, entry.buffer.duration - (entry.length || clipLengthMax)) : 0
      const previewKeys = new Set(['ArrowLeft', 'ArrowRight', 'Home', 'End', 'PageUp', 'PageDown'])

      const onPicked = (event) => {
        const input = event.target
        const file = input && input.files && input.files[0]
        if (input) input.value = ''
        if (!file) return
        const target = slot
        if (typeof file.size === 'number' && file.size > SOUND_MAX_BYTES) {
          setStatus({ text: copy.soundTooBig, tone: 'error' })
          return
        }
        decodeSound(file)
          .then(buffer => {
            setSoundSlot(target, buffer, file.name, 0, undefined, file)
            const current = sounds[target]
            return soundStore('readwrite', store => store.put({
              blob: file,
              name: file.name,
              start: current.start,
              length: current.length,
            }, target))
              .then(() => true, () => false)
              .then((persisted) => {
                const trimmed = (buffer.duration || 0) > SOUND_MAX_SECONDS
                if (!persisted) setStatus({ text: copy.soundDiskFailed, tone: 'error' })
                else setStatus({ text: trimmed ? copy.soundSavedLong : copy.soundSaved, tone: 'info' })
                // Picking a file is a deliberate request to hear it.
                previewSlot(target)
              })
          })
          .catch(() => { setStatus({ text: copy.soundUndecodable, tone: 'error' }) })
      }

      return h(React.Fragment, null,
        h(Styles, { key: 'style' }),
        h('div', { key: 'row', className: 'dsh-orb-row' },
          h('div', { key: 'text', className: 'dsh-orb-text' },
            h('div', { className: 'dsh-orb-title' }, copy.soundTitle),
            h('div', { className: 'dsh-orb-desc' },
              entry.name === '' ? copy.soundNowDefaultFor(stateName) : copy.soundNowFor(stateName, entry.name)),
            h('div', { key: 'repeat', className: 'dsh-orb-option' },
              h('span', null, copy.repeatSoundTitle),
              h('button', {
                type: 'button',
                className: 'dsh-orb-switch',
                role: 'switch',
                'aria-checked': louder,
                'aria-label': copy.repeatSoundTitle,
                title: copy.repeatSoundDesc,
                onClick: toggleLouder,
              }, h('span', { className: 'dsh-orb-knob' }))),
            entry.name === ''
              ? null
              : h('div', { key: 'clip', className: 'dsh-orb-option' },
                h('span', null, copy.clipTitle),
                h('span', null, copy.clipStart),
                h('input', {
                  type: 'range',
                  className: 'dsh-orb-range',
                  min: 0,
                  max: clipStartMax,
                  step: 0.1,
                  value: entry.start,
                  disabled: clipStartMax <= 0,
                  'aria-label': copy.clipStartLabel,
                  onChange: changeClip('start'),
                  onPointerUp: previewClip,
                  onKeyUp: (event) => { if (previewKeys.has(event.key)) previewClip() },
                }),
                h('span', { className: 'dsh-orb-value' }, copy.clipValue(entry.start.toFixed(1))),
                h('span', null, copy.clipLength),
                h('input', {
                  type: 'range',
                  className: 'dsh-orb-range',
                  min: clipLengthMin,
                  max: clipLengthMax,
                  step: 0.1,
                  value: entry.length,
                  disabled: !playable,
                  'aria-label': copy.clipLengthLabel,
                  onChange: changeClip('length'),
                  onPointerUp: previewClip,
                  onKeyUp: (event) => { if (previewKeys.has(event.key)) previewClip() },
                }),
                h('span', { className: 'dsh-orb-value' }, copy.clipValue(entry.length.toFixed(1))),
                h('span', { className: 'dsh-orb-hint' }, copy.clipHint)),
            status === null
              ? null
              : h('div', {
                className: 'dsh-orb-desc',
                'data-tone': status.tone,
                role: 'status',
              }, status.text)),
          h('div', { key: 'actions', className: 'dsh-orb-actions' },
            h('span', { key: 'slot', className: 'dsh-orb-select-wrap' },
              h('select', {
                className: 'dsh-orb-select',
                value: slot,
                'aria-label': copy.soundSlotLabel,
                onChange: (event) => { setSlotId(event.target.value); setStatus(null) },
              }, SOUND_SLOTS.map(id => h('option', { key: id, value: id },
                id === 'done'
                  ? copy.soundStateDone
                  : id === 'question' ? copy.soundStateQuestion : copy.soundStateApproval))),
              h('span', { className: 'dsh-orb-chevron', 'aria-hidden': true },
                h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, focusable: 'false' },
                  h('path', {
                    d: 'M4 6.5 L8 10.5 L12 6.5',
                    fill: 'none',
                    stroke: 'currentColor',
                    strokeWidth: 1.6,
                    strokeLinecap: 'round',
                    strokeLinejoin: 'round',
                  })))),
            h('button', {
              className: 'dsh-orb-action',
              type: 'button',
              onClick: choose,
              'aria-label': copy.soundTitle + '：' + copy.soundPick,
            }, copy.soundPick),
            h('button', {
              className: 'dsh-orb-action',
              type: 'button',
              onClick: () => previewSlot(slot),
              'aria-label': copy.soundTitle + '：' + copy.soundPreview,
            }, copy.soundPreview),
            entry.name === ''
              ? null
              : h('button', {
                key: 'reset',
                className: 'dsh-orb-action',
                type: 'button',
                onClick: reset,
                'aria-label': copy.soundTitle + '：' + copy.soundReset,
              }, copy.soundReset),
            h('input', {
              key: 'file',
              ref: fileRef,
              type: 'file',
              accept: 'audio/*',
              style: { display: 'none' },
              onChange: onPicked,
            }))))
    }

    /** The shared chevron of every themed select on the page. */
    function chevron() {
      return h('span', { className: 'dsh-orb-chevron', 'aria-hidden': true },
        h('svg', { viewBox: '0 0 16 16', width: 14, height: 14, focusable: 'false' },
          h('path', {
            d: 'M4 6.5 L8 10.5 L12 6.5',
            fill: 'none',
            stroke: 'currentColor',
            strokeWidth: 1.6,
            strokeLinecap: 'round',
            strokeLinejoin: 'round',
          })))
    }

    /** Bundle page row: whether an unhandled reminder enters the repeat chain. */
    function RepeatEnabledRow() {
      useLocaleTick()
      useUiTick()
      const enabled = settings.repeatEnabled
      const toggle = () => {
        const next = !settings.repeatEnabled
        settings.repeatEnabled = next
        writeFlag(REPEAT_ENABLED_KEY, next)
        notifyUi()
        if (!next) {
          forgetAllChases()
          return
        }
        try {
          if (statusSource) adoptPending(statusSource.getSnapshot())
        } catch (_error) {
          /* A status source gone during the toggle only costs this adoption. */
        }
      }
      return h('div', { className: 'dsh-orb-row' },
        h('div', { key: 'text', className: 'dsh-orb-text' },
          h('div', { className: 'dsh-orb-title' }, copy.repeatEnabledTitle),
          h('div', { className: 'dsh-orb-desc' }, copy.repeatEnabledDesc)),
        h('div', { key: 'actions', className: 'dsh-orb-actions' },
          h('button', {
            key: 'switch',
            type: 'button',
            className: 'dsh-orb-switch',
            role: 'switch',
            'aria-checked': enabled,
            'aria-label': copy.repeatEnabledTitle,
            onClick: toggle,
          }, h('span', { className: 'dsh-orb-knob' }))))
    }

    /** Bundle page row: the fixed wait between repeated reminders. */
    function RepeatGapRow() {
      useLocaleTick()
      useUiTick()
      const locked = !settings.repeatEnabled
      const pick = (event) => {
        if (locked) return
        const next = Number(event.target.value)
        if (!REPEAT_INTERVAL_CHOICES.includes(next)) return
        settings.repeatInterval = next
        writeValue(REPEAT_INTERVAL_KEY, next)
        notifyUi()
      }
      return h('div', {
        className: 'dsh-orb-row',
        'data-disabled': locked ? 'true' : undefined,
      },
        h('div', { key: 'text', className: 'dsh-orb-text' },
          h('div', { className: 'dsh-orb-title' }, copy.repeatGapTitle),
          h('div', { className: 'dsh-orb-desc' }, copy.repeatGapDesc)),
        h('div', { key: 'actions', className: 'dsh-orb-actions' },
          h('span', { key: 'gap', className: 'dsh-orb-select-wrap' },
            h('select', {
              className: 'dsh-orb-select',
              value: String(settings.repeatInterval),
              disabled: locked,
              'aria-label': copy.repeatGapTitle,
              onChange: pick,
            }, REPEAT_INTERVAL_CHOICES.map(seconds => h('option', {
              key: seconds,
              value: String(seconds),
            }, copy.repeatIntervalLabel(seconds)))),
            chevron())))
    }

    /** Bundle page row: how many repeats an unhandled reminder may send. */
    function RepeatCountRow() {
      useLocaleTick()
      useUiTick()
      const locked = !settings.repeatEnabled
      const pick = (event) => {
        if (locked) return
        const next = Number(event.target.value)
        if (!REPEAT_COUNT_CHOICES.includes(next)) return
        settings.repeatCount = next
        writeValue(REPEAT_COUNT_KEY, next)
        notifyUi()
      }
      return h('div', {
        className: 'dsh-orb-row',
        'data-disabled': locked ? 'true' : undefined,
      },
        h('div', { key: 'text', className: 'dsh-orb-text' },
          h('div', { className: 'dsh-orb-title' }, copy.repeatCountTitle),
          h('div', { className: 'dsh-orb-desc' }, copy.repeatCountDesc)),
        h('div', { key: 'actions', className: 'dsh-orb-actions' },
          h('span', { key: 'count', className: 'dsh-orb-select-wrap' },
            h('select', {
              className: 'dsh-orb-select',
              value: String(settings.repeatCount),
              disabled: locked,
              'aria-label': copy.repeatCountTitle,
              onChange: pick,
            }, REPEAT_COUNT_CHOICES.map(count => h('option', {
              key: count,
              value: String(count),
            }, copy.repeatCountLabel(count)))),
            chevron())))
    }

    /** Bundle page group: the three repeat settings under one heading. */
    function RepeatGroup() {
      useLocaleTick()
      return h('div', {
        key: 'repeat',
        className: 'dsh-orb-group',
        role: 'group',
        'aria-label': copy.repeatGroupTitle,
      },
      h('div', { key: 'title', className: 'dsh-orb-group-title' }, copy.repeatGroupTitle),
      h(RepeatEnabledRow, { key: 'enabled' }),
      h(RepeatGapRow, { key: 'interval' }),
      h(RepeatCountRow, { key: 'count' }))
    }

    /**
     * Bundle page row: a recurring daily window plus a one-off pause. Both only
     * silence the chime and the notification; the repeat chains keep running, and
     * the quiet-end watchdog restarts them at the first repeat interval.
     */
    function QuietRow() {
      useLocaleTick()
      useUiTick()
      const snoozed = settings.snoozeUntil > Date.now()
      const toggleDaily = () => {
        settings.quietDaily = !settings.quietDaily
        writeFlag(QUIET_KEY, settings.quietDaily)
        notifyUi()
        scheduleQuietWatch()
      }
      const pickTime = (side) => (event) => {
        const next = Number(event.target.value)
        if (!Number.isFinite(next) || next < 0 || next >= 24 * 60) return
        settings[side] = Math.round(next)
        writeValue(side === 'quietFrom' ? QUIET_FROM_KEY : QUIET_TO_KEY, settings[side])
        notifyUi()
        scheduleQuietWatch()
      }
      const pickSnooze = (event) => {
        const value = event.target.value
        if (value === '') return
        const until = value === 'morning'
          ? nextMorning()
          : Date.now() + Number(value) * 60 * 1000
        if (Number.isFinite(until) && until > Date.now()) {
          settings.snoozeUntil = until
          writeValue(SNOOZE_KEY, until)
          scheduleQuietWatch()
        }
        notifyUi()
        event.target.value = ''
      }
      const resume = () => {
        settings.snoozeUntil = 0
        writeValue(SNOOZE_KEY, 0)
        notifyUi()
        scheduleQuietWatch()
      }
      const status = []
      if (settings.quietDaily) {
        status.push(settings.quietFrom === settings.quietTo
          ? copy.quietEqual
          : copy.quietDailyOn(minuteLabel(settings.quietFrom), minuteLabel(settings.quietTo), settings.quietFrom > settings.quietTo))
      }
      if (snoozed) status.push(copy.quietSnoozeUntil(timeLabelAt(settings.snoozeUntil)))
      const clockSelect = (side, label) => h('span', { key: side, className: 'dsh-orb-select-wrap' },
        h('select', {
          className: 'dsh-orb-select',
          value: String(settings[side]),
          'aria-label': label,
          onChange: pickTime(side),
        }, TIME_OPTIONS.map(minute => h('option', {
          key: minute,
          value: String(minute),
        }, minuteLabel(minute)))),
        chevron())
      return h('div', { className: 'dsh-orb-row' },
        h('div', { key: 'text', className: 'dsh-orb-text' },
          h('div', { className: 'dsh-orb-title' }, copy.quietTitle),
          h('div', { className: 'dsh-orb-desc' }, copy.quietDesc),
          status.length === 0 ? null : h('div', { className: 'dsh-orb-desc' }, status.join(' · '))),
        h('div', { key: 'actions', className: 'dsh-orb-actions' },
          h('span', { key: 'dailyLabel', className: 'dsh-orb-action-label' }, copy.quietDailyShort),
          h('button', {
            key: 'daily',
            type: 'button',
            className: 'dsh-orb-switch',
            role: 'switch',
            'aria-checked': settings.quietDaily,
            'aria-label': copy.quietDaily,
            title: copy.quietDaily,
            onClick: toggleDaily,
          }, h('span', { className: 'dsh-orb-knob' })),
          settings.quietDaily ? clockSelect('quietFrom', copy.quietFromLabel) : null,
          settings.quietDaily ? h('span', { key: 'dash', className: 'dsh-orb-dash', 'aria-hidden': true }, '–') : null,
          settings.quietDaily ? clockSelect('quietTo', copy.quietToLabel) : null,
          h('span', { key: 'snooze', className: 'dsh-orb-select-wrap' },
            h('select', {
              className: 'dsh-orb-select',
              value: '',
              'aria-label': copy.quietSnoozePick,
              onChange: pickSnooze,
            },
            h('option', { value: '' }, copy.quietSnoozePick),
            h('option', { value: '30' }, copy.quietSnooze30),
            h('option', { value: '60' }, copy.quietSnooze60),
            h('option', { value: '240' }, copy.quietSnooze240),
            h('option', { value: 'morning' }, copy.quietSnoozeMorning)),
            chevron()),
          snoozed
            ? h('button', {
              key: 'resume',
              className: 'dsh-orb-action',
              type: 'button',
              onClick: resume,
            }, copy.quietResume)
            : null))
    }

    /**
     * Plugin page: the configuration rows on the bundle's own detail page, the seat
     * `plugins.bundle.config` gives a bundle for its configuration. `summary` is the
     * one-liner the same slot asks for elsewhere.
     */
    function BundleConfig(props) {
      useLocaleTick()
      useUiTick()
      if (props && props.view === 'summary') {
        return h('span', null, anyChannelOn() ? copy.summaryOn : copy.summaryOff)
      }
      return h('div', {
        style: { display: 'flex', flexDirection: 'column', width: '100%' },
      },
      h(ReminderRow, { key: 'reminder' }),
      h(SoundRow, { key: 'sound' }),
      h(NotifyRow, { key: 'notify' }),
      h(RepeatGroup, { key: 'repeat' }),
      h(QuietRow, { key: 'quiet' }))
    }

    return {
      // `locale` joins the required services: reading it with `ctx.get` at apply
      // time was enough while the runtime applied earlier, but a client locale
      // that hydrates later left this plugin permanently on the English table.
      inject: ['slots', 'locale'],
      apply(ctx) {
        hostContext = ctx
        // Drop the ring buffer a temporary diagnostic build left behind.
        try { window.localStorage.removeItem('dsh-harness-orb.debug') } catch (_error) { /* storage may be blocked */ }
        copy = copyFor(ctx)
        const refreshCopy = () => {
          const next = copyFor(ctx)
          if (next !== copy) {
            copy = next
            notifyCopy()
          }
        }
        // The snapshot also changes on language packs arriving, not only on a
        // language switch; a subscription covers both without polling.
        ctx.effect(() => {
          const locale = ctx.locale
          if (!locale || typeof locale.subscribe !== 'function') return
          return locale.subscribe(refreshCopy)
        }, 'dsh-harness-orb: locale snapshot')
        // Catch-up for a cold start where the service or the document language
        // settles after this plugin applied.
        ctx.effect(() => {
          const timers = [0, 250, 1000, 3000].map(delay => setTimeout(refreshCopy, delay))
          return () => {
            for (const timer of timers) clearTimeout(timer)
          }
        }, 'dsh-harness-orb: locale catch-up')
        ctx.on('locale/change', () => {
          copy = copyFor(ctx)
          notifyCopy()
        })
        void loadStoredSounds()
        // One configuration entry, on the bundle's own detail page: the plugin
        // is configured where the user reads about it, not in Settings.
        ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
          name: 'plugins.bundle.config',
          key: 'dsh-harness-orb',
        }, BundleConfig))
        // Follow the status table from apply() directly; see watchSessionStatus().
        const stopStatus = watchSessionStatus(ctx)
        ctx.effect(() => () => stopStatus(), 'dsh-harness-orb: session status cleanup')
        // Front or away: re-arm a pending chase from the full fixed interval
        // without resetting how many repeats it has already used.
        ctx.effect(() => {
          const onFocus = () => {
            restartChases()
          }
          const onBlur = () => {
            restartChases()
          }
          const onVisibility = () => {
            restartChases()
          }
          window.addEventListener('focus', onFocus)
          window.addEventListener('blur', onBlur)
          document.addEventListener('visibilitychange', onVisibility)
          return () => {
            window.removeEventListener('focus', onFocus)
            window.removeEventListener('blur', onBlur)
            document.removeEventListener('visibilitychange', onVisibility)
          }
        }, 'dsh-harness-orb: repeat reset')
        ctx.effect(() => {
          const unlock = () => {
            unlockAudio()
            requestNotificationPermission()
          }
          window.addEventListener('pointerdown', unlock, true)
          window.addEventListener('keydown', unlock, true)
          return () => {
            window.removeEventListener('pointerdown', unlock, true)
            window.removeEventListener('keydown', unlock, true)
          }
        }, 'dsh-harness-orb: audio unlock')
        // A quiet stretch that is already running when the page opens must end on
        // time too, not only when a setting is touched.
        scheduleQuietWatch()
        ctx.effect(() => () => {
          clearQuietWatch()
          forgetAllChases()
          closeActiveNotifications()
          stopPlaying()
          const context = audio
          audio = undefined
          if (context && typeof context.close === 'function') {
            try {
              context.close()
            } catch (_error) {
              /* A context that already ended needs no close. */
            }
          }
        }, 'dsh-harness-orb: audio lifetime')
      },
    }
  },
})
