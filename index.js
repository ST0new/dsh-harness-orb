/**
 * Host half of the attention-reminder bundle.
 *
 * The reminder itself runs in the browser half. This half contributes one
 * owner-only local endpoint, POST /dsh-harness-orb/focus, which lets a
 * notification click ask DSH Desktop to restore and raise a minimized window.
 * Page JavaScript cannot do that, and the Host has no direct Electron API, so
 * the endpoint uses DSH's single-instance activation: starting the app again
 * makes the running instance restore and focus its primary window.
 */
import { createWindowOpener } from './desktop-focus.js'

const FOCUS_PATH = '/dsh-harness-orb/focus'

function sendJson(res, status, value) {
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  res.end(JSON.stringify(value))
}

/**
 * Register the focus endpoint on the Host web server, when that service exists.
 * @param {import('@deepseek-ai/cordis').Context} ctx - Host context of this row.
 */
export function apply(ctx) {
  const openWindow = createWindowOpener()
  ctx.inject(['webServer'], (webCtx) => {
    webCtx.effect(() => webCtx.webServer.register({
      kind: 'exact',
      path: FOCUS_PATH,
      auth: 'required',
      handler(req, res, peer) {
        if (peer === undefined || peer.principal.kind !== 'owner') {
          sendJson(res, 403, { ok: false, error: 'owner required' })
          return
        }
        if (req.method !== 'POST') {
          res.setHeader('allow', 'POST')
          sendJson(res, 405, { ok: false, error: 'POST required' })
          return
        }
        // A header browsers cannot send cross-origin without a CORS preflight.
        if (req.headers['x-dsh-harness-orb'] !== 'focus') {
          sendJson(res, 400, { ok: false, error: 'invalid focus request' })
          return
        }
        sendJson(res, 200, { ok: true, ...openWindow() })
      },
    }), 'dsh-harness-orb: focus route')
  })
}
