// Vercel Function: POST /api/advice.
import { LIMITS, handleAdvice } from '../server/advice.js'
import { createAirFetcher } from '../server/openMeteo.js'
import { createRateLimiter } from '../server/rateLimit.js'

const allow = createRateLimiter(LIMITS.advice)
const fetchAir = createAirFetcher()

export default {
  async fetch(request) {
    return handleAdvice(request, { allow, fetchAir })
  },
}
