import { spawn as spawnProcess } from 'node:child_process'

/**
 * Build the function behind the notification focus endpoint.
 *
 * The Desktop Host runs inside DSH's Electron executable in Node mode. Starting
 * that executable again makes DSH's single-instance handshake focus the running
 * app, which restores and raises a minimized primary window. A browser DSH has
 * no window to restore, so there the function does nothing.
 *
 * @param {object} [options] - Overrides for tests.
 * @param {Function} [options.spawn] - Process spawn implementation.
 * @param {boolean} [options.isDesktop] - Whether this Host is DSH Desktop.
 * @param {string} [options.executable] - Executable to launch.
 * @param {Record<string, string | undefined>} [options.env] - Environment for the launch.
 * @param {number} [options.debounceMs] - Minimum gap between two launches.
 * @param {() => number} [options.now] - Clock for the debounce.
 * @returns {() => { launched: boolean, reason?: string }} The focus opener.
 */
export function createWindowOpener(options = {}) {
  const {
    spawn = spawnProcess,
    isDesktop = Boolean(process.versions && process.versions.electron),
    executable = process.execPath,
    env = process.env,
    debounceMs = 800,
    now = () => Date.now(),
  } = options
  let lastLaunch = -Infinity
  return function openPrimaryWindow() {
    if (!isDesktop) return { launched: false, reason: 'not-desktop' }
    const at = now()
    if (at - lastLaunch < debounceMs) return { launched: false, reason: 'debounced' }
    lastLaunch = at
    const childEnv = { ...env }
    // The Host itself runs with this set; the relaunched app must not inherit it.
    delete childEnv.ELECTRON_RUN_AS_NODE
    try {
      const child = spawn(executable, [], {
        env: childEnv,
        detached: true,
        stdio: 'ignore',
        windowsHide: true,
      })
      if (child && typeof child.on === 'function') child.on('error', () => {})
      if (child && typeof child.unref === 'function') child.unref()
      return { launched: true }
    } catch (_error) {
      return { launched: false, reason: 'spawn-failed' }
    }
  }
}
