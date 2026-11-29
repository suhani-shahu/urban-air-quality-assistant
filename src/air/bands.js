// US AQI categories (the scale Open-Meteo returns as `us_aqi`).
export const AQI_BANDS = [
  { id: 'good', max: 50, level: 0, label: 'Good' },
  { id: 'moderate', max: 100, level: 1, label: 'Moderate' },
  {
    id: 'sensitive',
    max: 150,
    level: 2,
    label: 'Unhealthy for sensitive groups',
  },
  { id: 'unhealthy', max: 200, level: 3, label: 'Unhealthy' },
  { id: 'veryUnhealthy', max: 300, level: 4, label: 'Very unhealthy' },
  { id: 'hazardous', max: Infinity, level: 5, label: 'Hazardous' },
]

/** Returns the AQI band for a value. Throws RangeError for a non-finite or negative AQI. */
export function getBand(aqi) {
  if (!Number.isFinite(aqi) || aqi < 0) {
    throw new RangeError(`Invalid AQI: ${aqi}`)
  }
  // The last band has no upper limit, so a band is always found.
  return AQI_BANDS.find((band) => aqi <= band.max) ?? AQI_BANDS[5]
}

// WHO 2021 air quality guideline values for 24-hour averages, in µg/m³.
export const WHO_24H = {
  pm2_5: { limit: 15, label: 'PM2.5' },
  pm10: { limit: 45, label: 'PM10' },
  nitrogen_dioxide: { limit: 25, label: 'NO₂' },
}

/** How many times a concentration is above (or below) the WHO 24-hour guideline, to 1 decimal. */
export function timesGuideline(pollutant, value) {
  if (!Object.hasOwn(WHO_24H, pollutant)) {
    throw new RangeError(`No WHO guideline for ${pollutant}`)
  }
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`Invalid concentration: ${value}`)
  }
  return Math.round((value / WHO_24H[pollutant].limit) * 10) / 10
}
