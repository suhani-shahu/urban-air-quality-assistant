// Checks applied to model text before it is shown. The rule plan never goes through these.
const NAME_TOKENS = /PM\s?2\.5|PM\s?10|NO\s?[2₂]|N95|FFP2|O3|O₃|SO2|CO2/gi
const MEDICAL_CLAIM =
  /\b(cures?|cured|diagnos\w*|prescri\w*|dosage|doses?|treat(?:s|ed|ment)?|heals?|detox\w*|reverses?|guarantee[sd]?|100%|completely safe|totally safe)\b/i
const MARKUP_OR_LINK = /[<>]|https?:|www\.|\]\(/i

/** Numbers in the text that are not in the allowed set. Pollutant names such as PM2.5 are ignored. */
export function findUnsupportedNumbers(text, allowed) {
  const stripped = text.replace(NAME_TOKENS, ' ')
  const numbers = stripped.match(/\d+(?:\.\d+)?/g) ?? []
  return numbers.filter((n) => !allowed.has(n))
}

export const hasMedicalClaim = (text) => MEDICAL_CLAIM.test(text)
export const hasMarkupOrLink = (text) => MARKUP_OR_LINK.test(text)

/** All text fields of a note: headline, summary and each tip. */
export function noteTexts(note) {
  return [
    note.headline,
    note.summary,
    ...note.tips.flatMap((tip) => [tip.title, tip.detail]),
  ]
}

/**
 * Decides whether a validated note is safe to show. Returns { ok: true } or
 * { ok: false, reason } where the reason is a short code for logging.
 */
export function checkNote(note, allowed) {
  for (const text of noteTexts(note)) {
    if (hasMarkupOrLink(text)) return { ok: false, reason: 'markup' }
    if (hasMedicalClaim(text)) return { ok: false, reason: 'medical' }
    if (findUnsupportedNumbers(text, allowed).length > 0) {
      return { ok: false, reason: 'number' }
    }
  }
  return { ok: true }
}
