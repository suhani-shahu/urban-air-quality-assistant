import { action } from './action.js'

/** Advice for keeping indoor air cleaner. */
export function indoorActions(facts, profile) {
  const { band, cleanest } = facts
  const level = band.level
  const out = []

  if (level >= 2) {
    const when = cleanest
      ? `Open windows only for a short time around ${cleanest.label}, then close them.`
      : 'Keep windows closed and open them briefly only when the air looks better.'
    out.push(
      action(
        'windows',
        'Close windows when outdoor air is at its worst',
        when,
        'Short airing in the cleanest hours lets in less pollution than leaving windows open all day.',
      ),
    )
  } else {
    out.push(
      action(
        'ventilate',
        'Ventilate freely',
        'With air in the Good or Moderate range, fresh air through open windows helps clear cooking and household odours.',
        'Indoor air is replaced by outdoor air, which is currently relatively clean.',
      ),
    )
  }

  if (profile.purifier) {
    out.push(
      action(
        'purifier',
        'Run your purifier where you spend the most time',
        'Keep doors and windows shut in that room, and check the filter is not overdue for replacement.',
        'A purifier only helps when the room is mostly sealed and the filter is working.',
      ),
    )
  } else if (level >= 2) {
    out.push(
      action(
        'low-cost',
        'Cut dust and seal gaps if you have no purifier',
        'Damp-mop instead of dry sweeping, seal gaps around doors, and consider a DIY box-fan filter (a box fan with MERV 13 filters) in the main room.',
        'Damp cleaning stops settled dust from going back into the air; a DIY filter can lower particles in a closed room, though a certified HEPA purifier is more dependable.',
      ),
    )
  }

  if (profile.cooking === 'biomass') {
    out.push(
      action(
        'cooking-biomass',
        'Move cooking smoke out of the living space',
        'Cook in a well-ventilated area with a chimney or open door, and switch to LPG or induction when you can.',
        'Wood, dung cake or coal smoke puts fine particles directly where your family breathes.',
      ),
    )
  } else if (profile.cooking === 'lpg') {
    out.push(
      action(
        'cooking-gas',
        'Use the exhaust fan or chimney while cooking',
        'Frying and tadka release fine particles even on gas, so switch the fan on before you start and leave it on afterwards.',
        'Removing the smoke at the stove keeps it from spreading through the house.',
      ),
    )
  }

  if (level >= 2) {
    out.push(
      action(
        'no-indoor-smoke',
        'Skip indoor smoke sources',
        'Avoid incense sticks, mosquito coils and candles indoors on high-pollution days.',
        'They add fine particles on top of what already comes in from outside.',
      ),
    )
  }
  return out
}
