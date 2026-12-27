# Attention reminders for DSH · dsh-harness-orb

English | [中文](README.md)

![Icon](icon.svg)

> 🎬 Video introduction (Bilibili · 1:49): [DSH Attention reminders — the real plugin page, install and usage](https://t.bilibili.com/1286443782983647266?share_source=pc_native)

A reminder plugin for DeepSeek Harness that **actually calls you back**: when a turn finishes, or when DSH is waiting for your approval or answer, it plays a chime and posts a system notification. While the window is in the background it always rings; while the window is in front it still rings for any **other session** you are not reading, and stays quiet only for the session you are viewing.

The green or amber dot in the sidebar is useful only when you happen to look back at the screen. This plugin gets you back from whatever else you are doing.

> 📖 **About 5 minutes to read** (~2,200 words). If you only want to install and configure it, read "Install" and "Configuration" — about a minute.

---

## Features

- **Two moments that trigger a reminder**
  - A turn finishes (including the session you are currently viewing);
  - DSH is waiting for you — tool approvals, agent questions, and any other interaction that needs your confirmation.
- **Reminds you while the window is in the background, and for any other session while it is in front**; only the session you are currently viewing stays quiet, so the app never interrupts your own reading.
- **The notification names the session**; clicking it opens that session, and in DSH Desktop a minimized or covered window is restored and brought to the front.
- **System notifications carry the plugin icon**, stay for a configurable time (5 / 10 / 30 / 60 seconds, 10 by default), and close when that time is up; a **Test** button on the plugin page confirms that system notifications appear without waiting for a real reminder.
- **Repeats can be turned off**: with **Repeat reminders** on, an unhandled reminder repeats at **Repeat interval** for up to **Repeat count** extra reminders. Defaults: every 1 minute, 3 repeats. With it off, no repeat chain is started.
- **Repeat interval and count are configurable**: the interval choices are 30 s / 1 / 3 / 5 / 10 minutes; the count is 1–10 repeats. The interval is fixed; it no longer grows.
- **Quiet hours**: a fixed window each day, and a one-off pause of 30 minutes / 1 hour / 4 hours / until tomorrow morning. Nothing rings during quiet time; the reminder is not dropped and resumes when the quiet time ends.
- **With repeats on, closing and reopening does not silence it**: on startup, reminders that are still waiting (unanswered requests, "finished" turns still unread in the sidebar) are adopted and chased with the same interval and count.
- **Three independent sounds**, one per state (finished / approval / question): the built-in chime, or your own audio file.
- **Volume follows the system**: there is no separate plugin volume; reminder sounds play at the system's current volume.
- **Pick a clip from your own file**: drag the start and length (0.3–5 seconds), so a long file only rings that segment; the choice is stored with the file on this machine.
- **Louder on repeats**: about 1.5x on the second reminder and 2x afterwards, with a switch to turn it off.

## Install

Requires **DeepSeek Harness Desktop** (or a DSH with the Web GUI). This plugin is a DSH bundle with one Host row and one browser module; there is **no build step** and it is **not published to npm**.

```mermaid
flowchart LR
    A["1. Copy the repo URL"] --> B["2. Settings → Plugins"] --> C["3. Add plugin"] --> D["4. Paste the URL and install"] --> E["5. Enable"] --> F["6. Configure on the plugin page"]
```

### Option 1: paste the repository URL (recommended)

1. Copy this repository's URL: `https://github.com/ST0new/dsh-harness-orb`
2. Open DSH → **Settings → Plugins** → **Add plugin**
3. Paste the URL into the install field and confirm (this clones the repository over git into the current profile, so it needs network access)
4. Enable the plugin on the plugin page; open it and the settings area below the description is where it is configured

> The install dialog itself uses a repository URL such as `https://github.com/author/dsh-plugin` as its example, so pasting this repository's link is enough — no manual `git clone` needed.

### Option 2: a local folder (for editing the code)

1. Clone the repository:

   ```bash
   git clone https://github.com/ST0new/dsh-harness-orb.git
   ```

2. **Settings → Plugins → Add plugin** → pick that folder.
3. Enable it and configure it on the plugin's own detail page, as above.

> This option **links** the folder into the profile, so later `git pull` changes take effect directly — switching the plugin off and on again on the plugin page reloads the browser module without restarting the app.

### Updating

When installed from the repository URL, the plugin page offers an **update** entry for this plugin (reinstall from the repository's latest commit). If there is no update entry, remove the plugin and add it again.

After installing, if the system notification does not appear the first time a reminder fires, check the system/app **notification permission**; when permission is unavailable the plugin still chimes.

## Configuration

The settings live on **the plugin's own detail page** (Settings → Plugins → open this plugin), below the description, in five rows:

![Reminder settings on the plugin detail page (older screenshot)](docs/images/plugin-config.png)

> Screenshot of the plugin detail page (dark theme; the shot is older, so the later Playback clip and System notification rows are not shown). Changes apply immediately, with no Save button — the preferences stay in this browser.

| Where | Control | Default | Notes |
| --- | --- | --- | --- |
| Enable reminders | Sound reminder / System notifications switches | Both on | Control chimes and notifications independently; turning sound on plays a sample chime, turning notifications on requests permission when needed |
| Reminder sound | Dropdown | Finished | Switches the slot (Finished / Approval / Question); each slot stores its own source |
| Choose file… | Button | — | Replaces the current slot's source and plays it at once |
| Test (reminder sound) | Button | — | Plays the current slot once |
| Use default | Button | — | Appears only when the current slot has a custom file; returns it to the built-in chime |
| Louder on repeats | Switch | On | The second reminder plays at about 1.5x and later ones at 2x; off keeps every reminder at the same level |
| Playback clip | Two sliders | start 0 s, 5 s long | Shown for a custom file only; length 0.3–5 seconds, and the start limit tightens with the chosen length |
| System notification | Dropdown | 10 s | Notification duration: 5 / 10 / 30 / 60 seconds; closes when the time is up |
| Test (system notification) | Button | — | Shows one test notification, without sound |
| Repeat settings → Repeat reminders | Switch | On | Whether unhandled reminders enter a repeat chain; off leaves only the first reminder |
| Repeat settings → Repeat interval | Dropdown | 1 min | 30 s / 1 / 3 / 5 / 10 minutes; the fixed interval between repeats |
| Repeat settings → Repeat count | Dropdown | 3 | How many times to repeat after the first reminder (1–10); with Repeat reminders off, both dropdowns are disabled |
| Quiet hours | Daily switch | Off | Turning it on shows the start/end dropdowns |
| Daily quiet hours | Two dropdowns | 22:00–08:00 | Half-hour steps (00:00–23:30); a start after the end crosses midnight |
| Pause… | Dropdown | Off | 30 minutes / 1 hour / 4 hours / until tomorrow 08:00; a "Resume" button appears while paused |

The two switches in **Enable reminders** are independent: sound alone never shows a notification; system notifications alone stay silent; both off stops reminders until one is turned back on. Both **Test** buttons are manual actions and work regardless of these switches.

**Repeat settings** takes one row: the group name on the left, then the **Repeat reminders** switch, **Repeat interval**, and **Repeat count** on the right. Turn on Repeat reminders, then set the fixed interval and how many repeats follow the first reminder. With Repeat reminders off, neither the interval nor the count applies; both dropdowns are disabled and no repeat chain starts. Their previous descriptions are now hover hints instead of taking page space.

The quiet-hours row shows its status only while daily quiet hours or a pause is active, for example "Daily 22:00–08:00 (next day) · Paused until 23:40".

How a custom sound is handled:

- Any format the browser can decode (mp3 / wav / ogg / m4a); 4 MB per file;
- It plays 5 seconds from the start by default; the **Playback clip** sliders choose the start and length (0.3–5 seconds), and that choice is stored with the file so later reminders use it;
- Volume is peak-normalized to the level of the built-in chime, so a loud file does not blow out your ears; the plugin no longer adjusts volume separately and follows the system volume;
- A new reminder cuts off the previous playback instead of stacking;
- A file that cannot be decoded is reported clearly and **the previous source stays** — the reminder never goes silent.

Each reminder's time and outcome are written to the browser console with the `[dsh-harness-orb]` prefix instead of appearing in the settings area.

## Behavior

**How it detects**: it reads `uiSession.sessionStatus` — the same per-session status the sidebar dots are drawn from, with `running` / `pendingInteraction` / `completionUnread` — and fires on the edges. The Host pushes this status over the page's existing connection, so this is **not polling**: a hidden window throttles timers, but push updates are not affected.

| Status change | Behavior |
| --- | --- |
| A new `pendingInteraction` request appears | Remind once; with repeats on, enter the repeat chain |
| `running` goes from true to false | Remind once (turn finished); repeat while the sidebar shows it unread and repeats are on |
| `completionUnread` goes from false to true | Remind once; with repeats on, repeat until you open that session |
| The request is answered / replaced, the unread flag clears (session opened), or both sound and notifications are off | No reminder, and the repeats for that session stop |
| The window comes back to the front | The session you are viewing stays quiet; other sessions still ring; the countdown restarts at Repeat interval without changing the repeat count already used |
| Inside a quiet window | No chime, no notification; the repeat count is not consumed and the countdown restarts at Repeat interval when the window ends |

```mermaid
flowchart TD
    Start["Turn ends or a request appears"] --> First["First reminder (window in the background, or another session, outside quiet time)"]
    First --> Check{"Handled?"}
    Check -- Handled / session opened --> Stop["Stop"]
    Check -- Not handled --> Gap["Remind again every Repeat interval<br/>stop when Repeat count is used up"]
    Gap --> Check
    Check -- Quiet time --> Hold["Silent, reminder kept"]
    Hold --> Gap
```

**When a repeat chain stops** (whichever comes first): you handle the request, you open that session (the unread flag clears), it is replaced by a new request in the same session, Repeat count is used up, Repeat reminders is turned off, both sound and notifications are off, or the page closes / the plugin unloads. **Coming back to the window does not stop it** — it only restarts the countdown at Repeat interval, so looking at it once, walking away without handling it, means another reminder after that interval.

**Repeat count is not consumed while the window is in front**: the viewed session is not interrupted and a wake that cannot ring does not count toward Repeat count (first reminders for other sessions still ring). While the window is in front the chain keeps checking at Repeat interval, and losing focus or hiding the window restarts the countdown from the same fixed interval without resetting the count already used.

**Quiet hours**: the fixed daily window (a start after the end crosses midnight — 22:00–08:00 covers the whole night) and the one-off pause (30 minutes / 1 hour / 4 hours / until tomorrow 08:00) both mute the chime and notification but **do not drop the reminder** — quiet wakes do not consume Repeat count; the moment the quiet time ends, the countdown restarts at Repeat interval. If the page is reopened while still inside quiet time, the end-of-window wake-up is re-armed too.

**Taking over on reopen (with repeats on only)**: reminders that already exist when the page opens are not folded into the baseline and ignored — unanswered requests and "finished but unread" turns enter the repeat chain again; they ring at once when the window is in the background or the reminder belongs to another session. So "approval waiting / turn finished → quit the app → reopen" does not silence that reminder for good. With Repeat reminders off, reopening does not adopt or announce them.

**System notification**: the card carries the plugin icon and status text. Its titles are now plainer: **This turn is done / Approval needed / Answer needed / Confirmation needed**. The first body line is "workspace · Session: session name"; when that is wider than about 28 Chinese characters (or the Session has no Workspace), only "Session: session name" remains. The session name itself is never truncated. Repeated reminders put "Reminder again · waiting N min" on a separate second body line; the redundant "still waiting for you" suffix is gone. There are no internal tool names. **Notification duration** decides how long the card stays on screen, and the plugin closes it then. Style, position and whether it appears at all are decided by the system; on Windows, turning off notifications for this app or enabling focus mode hides the card. Clicking the card asks DSH Desktop to restore and raise the primary window (including from minimized) and then opens that session; the **Test** button only restores the window.

**Front-window check**: `document.hidden || !document.hasFocus()`.

## Data and privacy

Everything stays in **this browser origin on this machine** — nothing is uploaded or sent to any service:

| What | Where | Key |
| --- | --- | --- |
| Sound reminder switch | `localStorage` | `dsh-harness-orb.sound-enabled` |
| System notification switch | `localStorage` | `dsh-harness-orb.notify-enabled` |
| Louder repeats | `localStorage` | `dsh-harness-orb.repeat-volume` |
| Notification duration (seconds) | `localStorage` | `dsh-harness-orb.notify-seconds` |
| Repeat reminders | `localStorage` | `dsh-harness-orb.repeat-enabled` |
| Repeat interval (seconds) | `localStorage` | `dsh-harness-orb.repeat-interval` |
| Repeat count | `localStorage` | `dsh-harness-orb.repeat-count` |
| Daily quiet hours (switch / start / end) | `localStorage` | `dsh-harness-orb.quiet-daily` / `.quiet-from` / `.quiet-to` |
| End of the one-off pause | `localStorage` | `dsh-harness-orb.snooze-until` |
| The three slots' custom sounds (with their playback clips) | `IndexedDB` database `dsh-harness-orb` → store `sounds` | `done` / `approval` / `question` |

The old master key `dsh-harness-orb.reminders` seeds both switches only while their own keys are absent.

The old volume key `dsh-harness-orb.volume` is no longer read; volume follows the system.

The old minute interval key `dsh-harness-orb.repeat-gap` and the gap cap key `dsh-harness-orb.max-gap` are no longer read; the new keys are `dsh-harness-orb.repeat-interval` (seconds) and `dsh-harness-orb.repeat-count`.

The DSH Desktop window origin is `dsh-app://app` (not a random port), so these preferences survive app restarts; opening `127.0.0.1:<port>` in a browser is a different origin with separate preferences.

The plugin does not read file contents, does not use the network, and does not write to the profile configuration.

## Compatibility

It depends on these DSH contracts; if DSH changes them, the plugin may need to follow:

- Services: `uiSession.sessionStatus` (a dedicated service since DSH 0.3; older releases hang it off `uiSession` — the plugin accepts both and waits for it), `sessions` (session list rows), `workspaces` (`list.getSnapshot()` supplies workspace titles for the notification body), `uiWorkspace` (`openSession`)
- Slot: `plugins.bundle.config` (the configuration seat on the plugin detail page, keyed by package name)
- Browser capabilities: `Notification`, `AudioContext`, `IndexedDB`
- Host: `webServer` (only for this plugin's own `POST /dsh-harness-orb/focus` endpoint) and DSH Desktop's single-instance activation (relaunching restores and focuses the primary window)

Developed and verified on DSH Desktop (Windows, profile `desktop`, Chinese / English UI). The plugin is not published to npm; it has been installed and confirmed that the plugin row activates and the configuration area renders on the plugin detail page. The repeat-chain timing was verified step by step with a fake-clock script (silent in front, fixed interval repeats after walking away, stopping when the count is used up, stopping on handling or opening the session, countdown reset on returning to the front without resetting the count, takeover on reopen, muting during quiet time and resuming when it ends), but it has not been timed manually for long stretches on a real machine.

## Known limitations

- **Nothing rings while the app is closed**: no process is running. Reopening takes over the reminders that are still waiting and restarts the timing from that point.
- **A hidden window can delay repeats**: the repeat chain depends on page timers, and a long-hidden window gets throttled, so a repeat may arrive a minute or two later than the chosen interval; the quiet-hours wake-up can also be about a minute late.
- **Quiet hours do not interrupt a running turn**: they only mute reminders; they do not pause the session or its tool calls.
- **The session you are currently viewing** rings once when it finishes and does not enter the repeat chain — DSH only marks stops outside the main view as unread, so there is no "unhandled" state to track, and no dot is left in the sidebar.
- **System notifications need permission**: without it no notification is shown; the chime still works if enabled, and the **Enable reminders** row notes the missing permission. The permission prompt is asked at most twice, never on every click. If notifications for this app are turned off or focus mode is on, the card is hidden and the duration setting has no visible effect.
- **Click-to-restore only works in DSH Desktop**: a browser uses its own notification-click behaviour; the desktop restore relaunches DSH to trigger its single-instance activation and depends on Desktop keeping that behaviour.
- **A blocked audio graph falls back to the system notification sound**: while sound reminders are on, a browser may keep WebAudio suspended until the first interaction, or the graph may fail; the toast then uses the system's own sound instead of staying silent, and a failed chime never swallows the notification. With sound reminders off the notification stays silent.
- **Subagents and sessions not listed in the sidebar** are not reminded about.
- A custom sound shows its **file name**: browsers do not expose the full path for security, and the file content is stored in IndexedDB on this machine.

## Changelog

### 0.0.3

- Support for the latest DeepSeek Harness (0.3). 0.3 split the per-session status into a dedicated `uiSession.sessionStatus` service; the plugin now subscribes to that service directly (the older `uiSession` property still works as a fallback), and reminders work again after the upgrade.
- System notifications carry the plugin icon; added a notification duration setting (5 / 10 / 30 / 60 seconds, 10 by default) and a **Test** button.
- Fixed real reminders chiming without a system notification: DSH 0.3 session ids are 44 characters, which made the old tag 65 characters (longer for approval / question) and exceeded the Windows 64-character notification ID limit. The tag is now a per-session fingerprint, and the last-reminder line reports "chimed, notification did not show".
- Clicking a system notification now restores and raises a minimized or background DSH Desktop window and opens the corresponding session; clicking **Test** restores the window too.
- Trimmed system-notification copy: the body shows "workspace · session" and falls back to the session name alone when the text is too long; internal tool names (such as `plugin_manager`) and descriptions that repeat the title are gone, and the test notification copy is shorter too.
- Decluttered the plugin page: removed the detail note, reordered settings to Enable reminders → Reminder sound → System notification → Repeat settings → Quiet hours, and shortened the plugin description, row descriptions and status copy.
- Split Enable reminders into two independent switches: sound and system notifications can be turned off separately; sound alone shows no notification, notifications alone stay silent, and turning both off pauses repeats. The old single switch seeds both new switches.
- Streamlined the sound and notification settings: both buttons are now named **Test**; Last reminder moved out of settings into a browser-console log; the separate plugin volume slider is gone (volume follows the system), while Louder on repeats stays.
- Grouped repeat settings under **Repeat settings**: **Repeat reminders** must be on before either dropdown can be changed, and off means no repeat chain. The interval is fixed at 30 s / 1 / 3 / 5 / 10 minutes; **Repeat count** allows 1–10 repeats after the first reminder. The old doubling backoff and gap cap are gone.
- The notification body now labels the first line with "Session:" and keeps "workspace · Session: session name" there; repeated reminders put "Reminder again · waiting N min" on a second line. The four titles became This turn is done / Approval needed / Answer needed / Confirmation needed.
- Merged the repeat settings into one row: **Repeat settings** on the left, with the Repeat reminders switch, Repeat interval and Repeat count on the right; their old descriptions moved to hover hints.

## Uninstall

Settings → Plugins → remove this plugin (or turn off the switch). The configuration area disappears with it; saved preferences stay in the browser and work again after reinstalling.

## Repository layout

```
dsh-harness-orb/
├── client.js          # Browser half: detection, chime, notification, settings rows (all the logic)
├── index.js           # Host half: owner-only POST /dsh-harness-orb/focus endpoint
├── desktop-focus.js   # Host helper: relaunches DSH so its single-instance handshake raises the window
├── cordis.patch.yml   # Loader patch: inserts the dsh-harness-orb row
├── package.json       # Package declaration and the dsh.bundle / dsh.client manifest
├── icon.svg           # Plugin icon
├── assets/
│   └── notify-69048277ac23.png  # 256x256 notification icon (rendered from icon.svg)
├── LICENSE            # MIT
├── locale/
│   ├── zh.json        # Chinese title and description shown on the plugin page
│   └── en.json        # English
├── docs/
│   ├── DETAIL.zh.md   # Empty detail placeholder (its blank frame is hidden by the plugin style)
│   ├── DETAIL.md      # Empty English placeholder
│   └── images/        # Screenshots used by the README
├── README.md          # Chinese
├── README.en.md       # This file
```

## Development

- No build step: `client.js` is the final artifact, loaded directly by DSH's client module loader; publishing is pushing to `main`.
- For local development, install with **Option 2 (local folder)**: the folder is linked into the profile, so after editing a file, switch the plugin off and on again and the page loads the new code.
- The chimes are synthesized with WebAudio oscillators — no audio assets; the three patterns live in `playSynth()`, and the repeat volume steps are `VOLUME_STEPS = [1, 1.5, 2]`.
- There is no separate plugin master volume: the old `dsh-harness-orb.volume` is no longer read, and sounds play at the system's current volume. `clipFor()` keeps a custom file's window inside the decoded duration and the five-second cap, and `playSample()` starts it with `source.start(0, start, length)`.
- The system-notification icon is a package asset: `assets/notify-69048277ac23.png` is published through the `./assets/*` export in `package.json`, and the client passes the URL from `require.asset('plugins/dsh-harness-orb/assets/...')` as the notification `icon`. The duration lives in `dsh-harness-orb.notify-seconds`, with the choices in `NOTIFY_DWELL_CHOICES` (10 seconds by default); `showNotification()` sets `requireInteraction: true` and `holdNotification()` closes the toast when its timer expires, while `closeActiveNotifications()` dismisses leftovers when the system notification switch is turned off or the plugin unloads. The notification tag comes from `notificationTag()`: Windows caps notification IDs at 64 UTF-16 units, and DSH 0.3 session ids are 44 characters, so each session contributes a 16-hex fingerprint and the longest tag is 42 characters.
- On a notification click, `requestDesktopFocus()` in `client.js` POSTs `/dsh-harness-orb/focus` only in DSH Desktop (where `window.dshDesktop` exists), then still calls `window.focus()` and opens the session. `index.js` checks the owner peer and the `x-dsh-harness-orb: focus` header, then `desktop-focus.js` spawns the current Electron executable again with `ELECTRON_RUN_AS_NODE` removed (the new instance exits at once); DSH's `second-instance` handler performs restore → show → focus. Browsers do not call this endpoint.
- The repeat chain uses a fixed interval: `settings.repeatInterval` is stored in seconds (default 60, choices in `REPEAT_INTERVAL_CHOICES`), and `settings.repeatCount` is the number of repeats after the first reminder (default 3, choices 1–10). `armChase()` re-arms with `repeatDelay()` until the count is used up; a wake that cannot ring (front window or quiet hours) does not consume a repeat. When `settings.repeatEnabled` is false, `track()` builds no repeat chain, turning the switch off clears existing chains, and reopen adoption is off too.
- Quiet-hours detection and the end-of-quiet wake-up live in `quietAt()` / `quietEnd()` / `scheduleQuietWatch()`: `quietAt` checks both the daily window and the one-off pause; quiet wakes do not consume repeats, and the countdown restarts at the fixed interval when the window ends.
- Installing/upgrading is done by DSH's plugin installer (`pnpm` cloning over git); no build artifacts are committed.

## License

[MIT](LICENSE) © 2026 ST0new

Free to use, modify, distribute and relicense, as long as the copyright and license notice are kept.
