// India's CPCB National AQI, approximated from current PM2.5 and PM10.
// Official CPCB values use 24-hour averages. This app only has current model
// values, so the result is an estimate and is always labelled as one.

// [concentration low, concentration high, index low, index high], in µg/m³.
const BREAKPOINTS = {
  pm2_5: [
    [0, 30, 0, 50],
    [31, 60, 51, 100],
    [61, 90, 101, 200],
    [91, 120, 201, 300],
    [121, 250, 301, 400],
    [251, 500, 401, 500],
  ],
  pm10: [
    [0, 50, 0, 50],
    [51, 100, 51, 100],
    [101, 250, 101, 200],
    [251, 350, 201, 300],
    [351, 430, 301, 400],
    [431, 600, 401, 500],
  ],
}

export const CPCB_BANDS = [
  { id: 'good', max: 50, label: 'Good' },
  { id: 'satisfactory', max: 100, label: 'Satisfactory' },
  { id: 'moderate', max: 200, label: 'Moderate' },
  { id: 'poor', max: 300, label: 'Poor' },
  { id: 'veryPoor', max: 400, label: 'Very poor' },
  { id: 'severe', max: Infinity, label: 'Severe' },
]

/** Sub-index for one pollutant, or null when the value is missing or invalid. */
export function subIndex(pollutant, value) {
  if (!Object.hasOwn(BREAKPOINTS, pollutant)) {
    throw new RangeError(`No CPCB breakpoints for ${pollutant}`)
  }
  if (!Number.isFinite(value) || value < 0) return null
  const table = BREAKPOINTS[pollutant]
  const last = table[table.length - 1]
  // Values beyond the table are capped at the top of the scale (500).
  if (value >= last[1]) return last[3]
  // Gaps between rows (for example 30 to 31) belong to the row above.
  const row = table.find(([, high]) => value <= high) ?? last
  const [cLow, cHigh, iLow, iHigh] = row
  const clamped = Math.max(value, cLow)
  return Math.round(((iHigh - iLow) / (cHigh - cLow)) * (clamped - cLow) + iLow)
}

/**
 * Approximate CPCB AQI: the higher of the PM2.5 and PM10 sub-indices.
 * Returns null when neither pollutant has a usable value.
 */
export function cpcbEstimate({ pm2_5, pm10 }) {
  const parts = [
    ['pm2_5', subIndex('pm2_5', pm2_5)],
    ['pm10', subIndex('pm10', pm10)],
  ].filter(([, v]) => v !== null)
  if (parts.length === 0) return null
  const [dominant, aqi] = parts.reduce((a, b) => (b[1] > a[1] ? b : a))
  const band = CPCB_BANDS.find((b) => aqi <= b.max) ?? CPCB_BANDS[5]
  return { aqi, band, dominant }
}
