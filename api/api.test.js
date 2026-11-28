import { describe, expect, it } from 'vitest'
import advice from './advice.js'
import note from './note.js'
import places from './places.js'

describe('Vercel function entry points', () => {
  it('export a fetch handler', () => {
    for (const fn of [advice, note, places])
      expect(typeof fn.fetch).toBe('function')
  })

  it('answer wrong methods without calling anything external', async () => {
    expect(
      (await advice.fetch(new Request('http://x/api/advice'))).status,
    ).toBe(405)
    expect((await note.fetch(new Request('http://x/api/note'))).status).toBe(
      405,
    )
    expect(
      (
        await places.fetch(
          new Request('http://x/api/places', { method: 'POST' }),
        )
      ).status,
    ).toBe(405)
  })
})
