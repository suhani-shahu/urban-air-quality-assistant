import { act, renderHook } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ApiError } from '../services/api.js'
import { useAirPlan } from './useAirPlan.js'
import { PROFILE } from '../test/fixtures.js'

const place = { label: 'Nagpur', latitude: 21.1, longitude: 79.1 }
const data = { label: 'Nagpur', facts: {}, plan: [] }
const note = { headline: 'h', summary: 's', tips: [] }

function deferred() {
  let resolve
  const promise = new Promise((r) => {
    resolve = r
  })
  return { promise, resolve }
}

describe('useAirPlan', () => {
  it('starts idle', () => {
    const { result } = renderHook(() => useAirPlan())
    expect(result.current.status).toBe('idle')
    expect(result.current.noteState.state).toBe('idle')
  })

  it('shows the plan first, then the note', async () => {
    const onResult = vi.fn()
    const { result } = renderHook(() =>
      useAirPlan({ advice: async () => data, note: async () => note }),
    )
    await act(() => result.current.request(place, PROFILE, onResult))
    expect(result.current.status).toBe('done')
    expect(result.current.result.label).toBe('Nagpur')
    expect(result.current.noteState).toEqual({ state: 'ready', note })
    expect(onResult).toHaveBeenCalledTimes(1)
  })

  it('keeps the plan when the note is unavailable', async () => {
    const { result } = renderHook(() =>
      useAirPlan({ advice: async () => data, note: async () => null }),
    )
    await act(() => result.current.request(place, PROFILE))
    expect(result.current.status).toBe('done')
    expect(result.current.noteState.state).toBe('unavailable')
  })

  it.each([
    [new ApiError('rate_limited'), /Too many requests/],
    [new ApiError('unavailable'), /unavailable right now/],
    [new Error('boom'), /Could not reach the server/],
  ])('maps %s to a clear message', async (failure, message) => {
    const { result } = renderHook(() =>
      useAirPlan({
        advice: async () => {
          throw failure
        },
      }),
    )
    await act(() => result.current.request(place, PROFILE))
    expect(result.current.status).toBe('error')
    expect(result.current.error).toMatch(message)
  })

  it('ignores a slow earlier response once a newer request exists', async () => {
    const slow = deferred()
    const advice = vi
      .fn()
      .mockReturnValueOnce(slow.promise)
      .mockResolvedValueOnce({ ...data, label: 'Newer' })
    const { result } = renderHook(() =>
      useAirPlan({ advice, note: async () => null }),
    )
    let first
    act(() => {
      first = result.current.request(place, PROFILE)
    })
    await act(() => result.current.request(place, PROFILE))
    await act(async () => {
      slow.resolve({ ...data, label: 'Older' })
      await first
    })
    expect(result.current.result.label).toBe('Newer')
  })

  it('loads the sensor reading without delaying the plan', async () => {
    const reading = { aqi: 90 }
    const { result } = renderHook(() =>
      useAirPlan({
        advice: async () => data,
        note: async () => note,
        sensor: async () => reading,
      }),
    )
    await act(() => result.current.request(place, PROFILE))
    expect(result.current.sensorState).toEqual({
      state: 'ready',
      sensor: reading,
    })
  })

  it('marks the sensor unavailable when there is no reading', async () => {
    const { result } = renderHook(() =>
      useAirPlan({
        advice: async () => data,
        note: async () => note,
        sensor: async () => null,
      }),
    )
    await act(() => result.current.request(place, PROFILE))
    expect(result.current.status).toBe('done')
    expect(result.current.sensorState.state).toBe('unavailable')
  })
})
