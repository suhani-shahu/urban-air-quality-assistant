// Vercel Function: GET /api/sensor (optional nearest sensor reading).
import { LIMITS, handleSensor } from '../server/advice.js'
import { createRateLimiter } from '../server/rateLimit.js'
import { createSensorFetcher } from '../server/waqi.js'

const allow = createRateLimiter(LIMITS.sensor)
const token = process.env.WAQI_TOKEN
// Without a token the route answers 503 and the page simply skips the card.
const fetchSensor = token ? createSensorFetcher({ token }) : null

export default {
  async fetch(request) {
    return handleSensor(request, { allow, fetchSensor })
  },
}
