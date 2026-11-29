import { action } from './action.js'

const MOVING_OUTDOORS = ['walk', 'twoWheeler', 'publicTransport']

/** Advice on when and how to be outdoors today. */
export function todayActions(facts, profile) {
  const { band, cleanest, usual, reductionPct } = facts
  const level = band.level
  const pm = facts.pollutants.pm2_5
  const out = []

  if (level === 0) {
    out.push(
      action(
        'outdoors-ok',
        'Normal outdoor routine is fine',
        'Air is in the Good range right now, so walks, play and exercise outside are fine.',
        `PM2.5 is ${pm} µg/m³ right now.`,
      ),
    )
  } else if (cleanest) {
    const usualName = profile.slot === 'none' ? null : profile.slot
    let impact = `Forecast PM2.5 in this window averages ${cleanest.avg} µg/m³, the lowest daytime window in the next 24 hours.`
    if (reductionPct !== null && usualName) {
      impact = `Compared with your usual ${usualName} slot (about ${usual.avg} µg/m³), that is about ${reductionPct}% less PM2.5 in the air you breathe.`
    }
    out.push(
      action(
        'timing',
        `Go out ${cleanest.day} between ${cleanest.label}`,
        'Plan walks, school runs and errands for the cleanest part of the day instead of your habitual time.',
        impact,
      ),
    )
  }

  if (level >= 3) {
    out.push(
      action(
        'exercise-indoors',
        'Move hard exercise indoors',
        'Swap running or sports outside for yoga, stretching or a home workout until the air improves.',
        'Breathing harder pulls more polluted air deeper into the lungs.',
      ),
    )
  } else if (level === 2) {
    out.push(
      action(
        'exercise-light',
        'Keep outdoor exercise light and short',
        'Choose an easy walk over a run, and stop if you feel a cough or tightness in the chest.',
        'Lighter effort means you breathe less polluted air per minute.',
      ),
    )
  }

  if (level >= 3 && MOVING_OUTDOORS.includes(profile.commute)) {
    out.push(
      action(
        'mask',
        'Wear a well-fitted N95 or FFP2 mask outside',
        'Pick one that seals around the nose and cheeks. A loose cloth or surgical mask does little against fine particles.',
        'A properly fitted N95 or FFP2 is designed to filter fine particles; gaps at the edges let polluted air bypass the filter.',
      ),
    )
  }
  return out
}
