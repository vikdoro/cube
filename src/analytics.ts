/*
 * Anonymous usage events for Umami (docs/analytics.md). Umami is cookieless and gets no personal data. Nothing here may
 * get in the player's way: a missing or failing Umami drops the event.
 */
type EventData = Record<string, string | number | boolean>
declare global { var umami: { track(name: string, data?: EventData): void } | undefined }

/** Send an event to Umami, or drop it if Umami isn't there. Never throws. */
export function track(name: string, data?: EventData): void {
  try { globalThis.umami?.track(name, data) } catch { /* blocked or broken: the app works the same */ }
}

/** Turns as a range, which reads better in Umami's breakdowns than raw numbers. */
export function turnsBucket(turns: number): string {
  if (turns <= 0) return '0'
  if (turns <= 10) return '1-10'
  if (turns <= 50) return '11-50'
  if (turns <= 200) return '51-200'
  return '201+'
}

/** Rolls to solve a scramble as a range (feature 10's decided buckets). */
export function rollsBucket(rolls: number): string {
  if (rolls <= 0) return '0'
  if (rolls <= 20) return '1-20'
  if (rolls <= 50) return '21-50'
  if (rolls <= 100) return '51-100'
  return '101+'
}

/** Visible time as a range. */
export function timeBucket(ms: number): string {
  if (ms < 30_000) return '<30s'
  if (ms < 120_000) return '30s-2m'
  if (ms < 600_000) return '2-10m'
  return '10m+'
}

/**
 * One visit's turns and visible time. `at` is a `performance.now()` time. A factory so tests can drive the clock; the app
 * uses the one `visit`. The totals keep growing across hide and show, so a visit hidden twice reports twice.
 */
export function createVisit(at: number) {
  let turns = 0
  let visibleMs = 0
  let shownAt: number | null = at // null while hidden
  return {
    turn() { turns++ },
    shown(at: number) { if (shownAt === null) shownAt = at },
    hidden(at: number) {
      if (shownAt === null) return
      visibleMs += at - shownAt
      shownAt = null
      track('visit-end', { turns: turnsBucket(turns), time: timeBucket(visibleMs) })
    },
  }
}

/** This page's visit, counted from when the module loads. */
export const visit = createVisit(performance.now())

/**
 * Add Umami's script (production with a website id only, so dev and preview links send nothing, with no HTML templating)
 * and send `visit-end` when the page is hidden. Only `visibilitychange`, not `pagehide`: it is the last event mobile
 * browsers fire reliably, and a repeated hide is ignored anyway. Called once from main.ts.
 */
export function startAnalytics(): void {
  const id = import.meta.env.VITE_UMAMI_WEBSITE_ID
  if (import.meta.env.PROD && id) {
    const script = document.createElement('script')
    script.defer = true
    script.src = import.meta.env.VITE_UMAMI_SRC || 'https://cloud.umami.is/script.js'
    script.dataset.websiteId = id
    document.head.append(script)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') visit.hidden(performance.now())
    else visit.shown(performance.now())
  })
}
