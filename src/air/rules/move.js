import { action } from './action.js'

/** Lower-emission travel and household habits. */
export function moveActions(facts, profile) {
  const level = facts.band.level
  const out = []

  if (profile.commute === 'car') {
    out.push(
      action(
        'car-trips',
        'Replace one or two car trips',
        'Try public transport, a shared ride or a combined errand run on days you do not need the car.',
        'Each trip you skip takes your vehicle’s exhaust off the street where your neighbours breathe.',
      ),
    )
  } else if (profile.commute === 'twoWheeler') {
    out.push(
      action(
        'two-wheeler-route',
        'Choose quieter roads and avoid peak traffic',
        'A route a few streets away from the main road, or leaving outside rush hour, lowers your exposure to exhaust.',
        'Pollution is higher right next to heavy traffic than a few streets away.',
      ),
    )
  } else if (
    profile.commute === 'publicTransport' ||
    profile.commute === 'walk'
  ) {
    out.push(
      action(
        'keep-low-emission',
        'Keep using low-emission travel',
        'Walking, cycling and public transport add the least pollution to your street. On bad-air days, pick the cleanest window and quieter roads.',
        'Your trips add little exhaust to the local air.',
      ),
    )
  } else {
    out.push(
      action(
        'home-day',
        'Working from home saves a trip',
        'Combine errands into one outing in the cleanest window instead of several trips.',
        'Fewer trips means less exhaust and less time outdoors in polluted air.',
      ),
    )
  }

  if (level >= 2) {
    out.push(
      action(
        'no-burning',
        'Do not burn leaves, trash or wood for warmth',
        'Use blankets or an electric heater, and report open burning in your area to the local authority.',
        'Open burning is a major local source of fine particles in winter.',
      ),
    )
  }
  return out
}
