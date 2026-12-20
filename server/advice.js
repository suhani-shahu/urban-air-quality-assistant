import { z } from 'zod'
import { buildFacts } from '../src/air/facts.js'
import { safePlaceLabel } from '../src/air/format.js'
import { COMMUTES, COOKING_FUELS, OUTDOOR_SLOTS } from '../src/air/profile.js'
import { buildPlan } from '../src/air/rules.js'
import { clientKey, json, readJson, withTimeout } from './http.js'
import { buildNotePrompt, parseNote } from './note.js'
import { QUERY_PATTERN, searchPlaces } from './openMeteo.js'

const MODEL_TIMEOUT_MS = 20000

export const LIMITS = {
  places: { max: 30, windowMs: 10 * 60 * 1000 },
  advice: { max: 30, windowMs: 10 * 60 * 1000 },
  note: { max: 10, windowMs: 10 * 60 * 1000 },
  sensor: { max: 30, windowMs: 10 * 60 * 1000 },
}

const ids = (list) => list.map((item) => item.id)

const adviceSchema = z
  .object({
    lat: z.number().min(-90).max(90),
    lon: z.number().min(-180).max(180),
    label: z.string().max(120).optional(),
    profile: z
      .object({
        children: z.boolean(),
        olderAdults: z.boolean(),
        heartLung: z.boolean(),
        purifier: z.boolean(),
        commute: z.enum(ids(COMMUTES)),
        cooking: z.enum(ids(COOKING_FUELS)),
        slot: z.enum(ids(OUTDOOR_SLOTS)),
      })
      .strict(),
  })
  .strict()

function limited(request, allow, method) {
  if (request.method !== method) {
    return json(405, { error: 'method_not_allowed' }, { Allow: method })
  }
  if (!allow(clientKey(request))) {
    return json(429, { error: 'rate_limited' }, { 'Retry-After': '600' })
  }
  return null
}

function logFailure(scope, error) {
  // Log only status and error name, never the message, which may echo input.
  console.error(`${scope}: failed`, error?.status ?? '', error?.name ?? '')
}

/** GET /api/places?q=... */
export async function handlePlaces(request, { allow, fetchFn }) {
  const refusal = limited(request, allow, 'GET')
  if (refusal) return refusal
  const q = (new URL(request.url).searchParams.get('q') ?? '').trim()
  if (!QUERY_PATTERN.test(q)) return json(400, { error: 'invalid_query' })
  try {
    return json(200, { places: await searchPlaces(q, fetchFn) })
  } catch (error) {
    logFailure('places', error)
    return json(502, { error: 'places_unavailable' })
  }
}

// Plain decimal numbers only. An empty value must not turn into 0 (Gulf of Guinea).
const coordinate = (limit) =>
  z
    .string()
    .regex(/^-?\d{1,3}(\.\d{1,6})?$/)
    .transform(Number)
    .pipe(z.number().min(-limit).max(limit))

const sensorSchema = z.object({ lat: coordinate(90), lon: coordinate(180) })

/** GET /api/sensor?lat=&lon=: the nearest sensor reading, or { sensor: null }. */
export async function handleSensor(request, { allow, fetchSensor }) {
  const refusal = limited(request, allow, 'GET')
  if (refusal) return refusal
  if (!fetchSensor) return json(503, { error: 'not_configured' })
  const params = new URL(request.url).searchParams
  const parsed = sensorSchema.safeParse({
    lat: params.get('lat') ?? '',
    lon: params.get('lon') ?? '',
  })
  if (!parsed.success) return json(400, { error: 'invalid_input' })
  try {
    return json(200, {
      sensor: await fetchSensor(parsed.data.lat, parsed.data.lon),
    })
  } catch (error) {
    logFailure('sensor', error)
    return json(502, { error: 'sensor_unavailable' })
  }
}

async function loadContext(request, fetchAir) {
  const { body, response } = await readJson(request)
  if (response) return { response }
  const parsed = adviceSchema.safeParse(body)
  if (!parsed.success)
    return { response: json(400, { error: 'invalid_input' }) }
  const { lat, lon, profile } = parsed.data
  const label = safePlaceLabel(parsed.data.label)
  try {
    const air = await fetchAir(lat, lon)
    const facts = buildFacts(air, profile)
    return { label, profile, facts, plan: buildPlan(facts, profile) }
  } catch (error) {
    logFailure('air', error)
    return { response: json(502, { error: 'air_unavailable' }) }
  }
}

/** POST /api/advice: live air data, facts and the rule-based plan. No AI involved. */
export async function handleAdvice(request, { allow, fetchAir }) {
  const refusal = limited(request, allow, 'POST')
  if (refusal) return refusal
  const ctx = await loadContext(request, fetchAir)
  if (ctx.response) return ctx.response
  return json(200, { label: ctx.label, facts: ctx.facts, plan: ctx.plan })
}

/** POST /api/note: an optional AI note, checked before it is returned. */
export async function handleNote(request, { allow, fetchAir, generate }) {
  const refusal = limited(request, allow, 'POST')
  if (refusal) return refusal
  if (!generate) return json(503, { error: 'not_configured' })
  const ctx = await loadContext(request, fetchAir)
  if (ctx.response) return ctx.response

  try {
    const text = await withTimeout(
      generate(buildNotePrompt(ctx)),
      MODEL_TIMEOUT_MS,
    )
    const result = parseNote(text, ctx.facts)
    if (!result.note) {
      console.error('note: rejected', result.reason)
      return json(502, { error: 'bad_ai_response' })
    }
    return json(200, { note: result.note })
  } catch (error) {
    logFailure('note', error)
    return json(502, { error: 'ai_unavailable' })
  }
}
