// Time helpers work on Open-Meteo local time strings such as "2026-11-22T14:00".
export const SLOTS = {
  morning: { label: 'Morning', start: 6, end: 9 },
  midday: { label: 'Midday', start: 11, end: 14 },
  evening: { label: 'Evening', start: 17, end: 20 },
}

const WINDOW_HOURS = 2
const HORIZON_HOURS = 24
// A window may start between 06:00 and 19:00 so it ends by 21:00.
const FIRST_START = 6
const LAST_START = 19

function parseTime(time) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):/.exec(time)
  if (!match) throw new RangeError(`Invalid time: ${time}`)
  const [, y, mo, d, h] = match.map(Number)
  return { hourIndex: Date.UTC(y, mo - 1, d, h) / 3600000, hour: h }
}

const pad = (n) => String(n).padStart(2, '0')

/** The hourly entries from the current hour onward, for the next 24 hours, skipping missing values. */
export function upcomingHours(hourly, currentTime) {
  const now = parseTime(currentTime).hourIndex
  return hourly
    .filter((entry) => Number.isFinite(entry.pm2_5))
    .map((entry) => ({ ...entry, ...parseTime(entry.time) }))
    .filter(
      (entry) =>
        entry.hourIndex >= now && entry.hourIndex < now + HORIZON_HOURS,
    )
}

function windowAt(entries, startIndex) {
  const first = entries[startIndex]
  const part = entries.slice(startIndex, startIndex + WINDOW_HOURS)
  if (part.length < WINDOW_HOURS) return null
  const contiguous = part.every(
    (entry, i) => entry.hourIndex === first.hourIndex + i,
  )
  if (!contiguous) return null
  const avg = part.reduce((sum, entry) => sum + entry.pm2_5, 0) / part.length
  return {
    startTime: first.time,
    startHour: first.hour,
    endHour: (first.hour + WINDOW_HOURS) % 24,
    hourIndex: first.hourIndex,
    avg: Math.round(avg * 10) / 10,
  }
}

function allWindows(entries) {
  return entries
    .map((_, i) => windowAt(entries, i))
    .filter(Boolean)
    .filter((w) => w.startHour >= FIRST_START && w.startHour <= LAST_START)
}

/** The two-hour daytime window with the lowest average PM2.5, or null if none fits. */
export function cleanestWindow(entries) {
  const windows = allWindows(entries)
  if (windows.length === 0) return null
  return windows.reduce((best, w) => (w.avg < best.avg ? w : best))
}

/** The next window that matches the person's usual outdoor slot, or null. */
export function usualWindow(entries, slotId) {
  if (!Object.hasOwn(SLOTS, slotId)) return null
  const slot = SLOTS[slotId]
  const windows = allWindows(entries)
  const sameStart = windows.find((w) => w.startHour === slot.start)
  return sameStart ?? null
}

/** "11:00–13:00" */
export function windowLabel(window) {
  return `${pad(window.startHour)}:00–${pad(window.endHour)}:00`
}

/** "today" or "tomorrow" relative to the current local time. */
export function dayWord(window, currentTime) {
  const now = parseTime(currentTime)
  const dayDiff =
    Math.floor(window.hourIndex / 24) - Math.floor(now.hourIndex / 24)
  return dayDiff <= 0 ? 'today' : 'tomorrow'
}

/**
 * Compares the cleanest window with the person's usual one. The reduction is
 * only returned when it is at least 10%, so small differences are not oversold.
 */
export function compareWindows(entries, slotId) {
  const cleanest = cleanestWindow(entries)
  const usual = usualWindow(entries, slotId)
  /** @type {number | null} */
  let reductionPct = null
  if (cleanest && usual && usual.avg > 0) {
    const pct = Math.round(((usual.avg - cleanest.avg) / usual.avg) * 100)
    if (pct >= 10) reductionPct = pct
  }
  return { cleanest, usual, reductionPct }
}
