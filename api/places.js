// Vercel Function: GET /api/places?q=. All logic lives in server/ so it can be tested.
import { LIMITS, handlePlaces } from '../server/advice.js'
import { createRateLimiter } from '../server/rateLimit.js'

const allow = createRateLimiter(LIMITS.places)

export default {
  async fetch(request) {
    return handlePlaces(request, { allow, fetchFn: globalThis.fetch })
  },
}
