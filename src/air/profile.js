export const COMMUTES = [
  { id: 'walk', label: 'Walk or cycle' },
  { id: 'twoWheeler', label: 'Two-wheeler' },
  { id: 'publicTransport', label: 'Bus, metro or auto' },
  { id: 'car', label: 'Car' },
  { id: 'home', label: 'Mostly at home' },
]

export const COOKING_FUELS = [
  { id: 'lpg', label: 'LPG or piped gas' },
  { id: 'electric', label: 'Electric or induction' },
  { id: 'biomass', label: 'Wood, dung cakes or coal' },
]

export const OUTDOOR_SLOTS = [
  { id: 'morning', label: 'Morning (06:00–09:00)' },
  { id: 'midday', label: 'Midday (11:00–14:00)' },
  { id: 'evening', label: 'Evening (17:00–20:00)' },
  { id: 'none', label: 'I rarely go out' },
]

/**
 * Household answers. Nothing here identifies a person and nothing is stored.
 * @typedef {{
 *   children: boolean,
 *   olderAdults: boolean,
 *   heartLung: boolean,
 *   purifier: boolean,
 *   commute: string,
 *   cooking: string,
 *   slot: string,
 * }} Profile
 */

/** @type {Profile} */
export const DEFAULT_PROFILE = {
  children: false,
  olderAdults: false,
  heartLung: false,
  purifier: false,
  commute: 'publicTransport',
  cooking: 'lpg',
  slot: 'evening',
}

const BOOLEAN_KEYS = ['children', 'olderAdults', 'heartLung', 'purifier']
const CHOICES = {
  commute: COMMUTES,
  cooking: COOKING_FUELS,
  slot: OUTDOOR_SLOTS,
}

/** Returns a clean profile, replacing anything missing or unexpected with the default. */
/** @returns {Profile} */
export function normalizeProfile(input) {
  const source = input && typeof input === 'object' ? input : {}
  const profile = { ...DEFAULT_PROFILE }
  for (const key of BOOLEAN_KEYS) {
    if (typeof source[key] === 'boolean') profile[key] = source[key]
  }
  for (const [key, options] of Object.entries(CHOICES)) {
    if (options.some((option) => option.id === source[key])) {
      profile[key] = source[key]
    }
  }
  return profile
}
