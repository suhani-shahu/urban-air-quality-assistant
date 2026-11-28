export const MAX_BODY_CHARS = 2048

export function json(status, body, headers = {}) {
  return Response.json(body, {
    status,
    headers: {
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...headers,
    },
  })
}

export function clientKey(request) {
  const forwarded = request.headers.get('x-forwarded-for') ?? ''
  return forwarded.split(',')[0].trim() || 'unknown'
}

/** Reads a small JSON body. Returns { body } or { response } with the error to send. */
export async function readJson(request) {
  if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY_CHARS) {
    return { response: json(413, { error: 'too_large' }) }
  }
  try {
    const text = await request.text()
    if (text.length > MAX_BODY_CHARS) {
      return { response: json(413, { error: 'too_large' }) }
    }
    return { body: JSON.parse(text) }
  } catch {
    return { response: json(400, { error: 'invalid_json' }) }
  }
}

export function withTimeout(promise, ms) {
  let timer
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('timeout')), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}
