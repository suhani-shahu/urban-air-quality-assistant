import { DEFAULT_PROFILE } from '../air/profile.js'

const pad = (n) => String(n).padStart(2, '0')

// Same shape Open-Meteo returns (current + hourly, local time). Values are
// synthetic: high overnight and in the evening, lowest around midday.
const SHAPE = [
  90, 95, 98, 100, 96, 90, 80, 70, 60, 50, 44, 40, 38, 40, 46, 55, 65, 80, 92,
  96, 98, 100, 98, 95,
]

export function makeAir({
  aqi = 132,
  pm2_5 = 31.1,
  pm10 = 52.4,
  no2 = 18.2,
  scale = 0.4,
  currentTime = '2026-11-22T14:00',
} = {}) {
  const hourly = []
  for (let day = 0; day < 2; day++) {
    for (let hour = 0; hour < 24; hour++) {
      hourly.push({
        time: `2026-11-${22 + day}T${pad(hour)}:00`,
        pm2_5: Math.round(SHAPE[hour] * scale * 10) / 10,
      })
    }
  }
  return {
    current: {
      time: currentTime,
      pm2_5,
      pm10,
      nitrogen_dioxide: no2,
      ozone: 61,
      us_aqi: aqi,
      european_aqi: 70,
    },
    hourly,
  }
}

/** The raw Open-Meteo air-quality JSON for the same data. */
export function makeAirResponse(options) {
  const air = makeAir(options)
  return {
    latitude: 21.15,
    longitude: 79.1,
    timezone: 'Asia/Kolkata',
    current: air.current,
    hourly: {
      time: air.hourly.map((h) => h.time),
      pm2_5: air.hourly.map((h) => h.pm2_5),
    },
  }
}

export const GEO_RESPONSE = {
  results: [
    {
      id: 1262180,
      name: 'Nagpur',
      latitude: 21.14631,
      longitude: 79.08491,
      country: 'India',
      admin1: 'Maharashtra',
    },
    {
      id: 2,
      name: 'Nagpur',
      latitude: 21.2,
      longitude: 79.2,
      country: 'India',
    },
  ],
}

export const PROFILE = { ...DEFAULT_PROFILE }

export function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}
