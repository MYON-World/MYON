export function isMobileDevice(nav) {
  return nav.userAgentData?.mobile === true ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(nav.userAgent ?? '') ||
    (/Mac/i.test(nav.platform ?? '') && nav.maxTouchPoints > 1)
}

// Must be invoked directly from the user's click; unsupported/rejected requests are non-blocking.
export async function enterMobileFullscreen(doc, mobile) {
  if (!mobile || doc.fullscreenElement || !doc.fullscreenEnabled) return false
  try {
    await doc.documentElement.requestFullscreen()
    return true
  } catch {
    return false
  }
}

export async function leaveGameFullscreen(doc, request) {
  if (!(await request) || !doc.fullscreenElement) return
  try { await doc.exitFullscreen() } catch { /* Home remains available. */ }
}
