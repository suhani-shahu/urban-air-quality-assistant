import { action } from './action.js'

/** Extra care for children, older adults and people with heart or lung conditions. */
export function protectActions(facts, profile) {
  const level = facts.band.level
  const slotNote = facts.cleanest
    ? ` The cleanest window is ${facts.cleanest.label}.`
    : ''
  const out = []

  if (profile.children && level >= 1) {
    out.push(
      action(
        'children',
        'Shift children’s outdoor play to the cleanest window',
        `Keep playtime short when air is poor and move games indoors on very unhealthy days.${slotNote}`,
        'Children breathe faster for their size, so they take in more air per kilogram than adults.',
      ),
    )
  }
  if (profile.olderAdults && level >= 1) {
    out.push(
      action(
        'older-adults',
        'Keep walks short and in the cleanest window',
        `Take it easy outside and keep regular medicines at hand.${slotNote}`,
        'Older adults are more sensitive to fine particles, so shorter exposure matters more.',
      ),
    )
  }
  if (profile.heartLung && level >= 1) {
    out.push(
      action(
        'heart-lung',
        'Follow your doctor’s plan and watch for symptoms',
        'Keep prescribed inhalers or medicines nearby. Contact a doctor if breathlessness, wheezing or chest discomfort gets worse.',
        'People with heart or lung conditions can react to smaller increases in air pollution.',
      ),
    )
  }
  return out
}
