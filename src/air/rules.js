import { indoorActions } from './rules/indoor.js'
import { moveActions } from './rules/move.js'
import { protectActions } from './rules/protect.js'
import { todayActions } from './rules/today.js'

const MAX_PER_SECTION = 4

/**
 * Builds the deterministic plan from the facts and the profile. Every
 * statement is either generic guidance or a number taken from the facts, so
 * it can be shown without any AI.
 *
 * @param {import('./facts.js').Facts} facts
 * @param {import('./profile.js').Profile} profile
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
