// Vercel Function: POST /api/note (optional AI note).
import { LIMITS, handleNote } from '../server/advice.js'
import { createGenerator } from '../server/gemini.js'
import { createAirFetcher } from '../server/openMeteo.js'
import { createRateLimiter } from '../server/rateLimit.js'

const allow = createRateLimiter(LIMITS.note)
const fetchAir = createAirFetcher()
const generate = createGenerator(process.env)

export default {
  async fetch(request) {
    return handleNote(request, { allow, fetchAir, generate })
  },
}
