const MAX_PER_SECTION = 4

const MOVING_OUTDOORS = ['walk', 'twoWheeler', 'publicTransport']

function action(id, title, detail, impact) {
  return { id, title, detail, impact }
}

function todayActions(facts, profile) {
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

function indoorActions(facts, profile) {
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

function moveActions(facts, profile) {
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

function protectActions(facts, profile) {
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

/**
 * Builds the deterministic plan from the facts and the profile. Every
 * statement is either generic guidance or a number taken from the facts, so
 * it can be shown without any AI.
 */
export function buildPlan(facts, profile) {
  const sections = [
    {
      id: 'today',
      title: 'Plan today',
      actions: todayActions(facts, profile),
    },
    {
      id: 'indoor',
      title: 'Keep indoor air cleaner',
      actions: indoorActions(facts, profile),
    },
    {
      id: 'move',
      title: 'Lower-emission habits',
      actions: moveActions(facts, profile),
    },
    {
      id: 'protect',
      title: 'Protect those most at risk',
      actions: protectActions(facts, profile),
    },
  ]
  return sections
    .map((section) => ({
      ...section,
      actions: section.actions.slice(0, MAX_PER_SECTION),
    }))
    .filter((section) => section.actions.length > 0)
}
