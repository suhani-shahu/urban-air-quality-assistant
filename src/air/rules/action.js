/**
 * One piece of advice: what to do, how, and what it changes.
 * @typedef {{ id: string, title: string, detail: string, impact: string }} Action
 */

/** @returns {Action} */
export function action(id, title, detail, impact) {
  return { id, title, detail, impact }
}
