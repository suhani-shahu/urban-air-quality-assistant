import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { axe } from 'vitest-axe'
import { describe, expect, it, vi } from 'vitest'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import ForecastChart from './components/ForecastChart.jsx'
import NoteCard from './components/NoteCard.jsx'
import PlaceSearch from './components/PlaceSearch.jsx'
import { buildFacts } from './air/facts.js'
import { buildPlan } from './air/rules.js'
import {
  ApiError,
  findPlaces,
  getAdvice,
  getNote,
  getSensor,
} from './services/api.js'
import { PROFILE, jsonResponse, makeAir } from './test/fixtures.js'

const place = {
  label: 'Nagpur, Maharashtra, India',
  latitude: 21.1,
  longitude: 79.1,
}
const facts = buildFacts(makeAir(), PROFILE)
const advice = { label: place.label, facts, plan: buildPlan(facts, PROFILE) }
const note = {
  headline: 'A hazy afternoon',
  summary: 'AQI is 132 today.',
  tips: [{ title: 'Wash up', detail: 'Rinse your face.' }],
}
const search = vi.fn(async () => [place])

async function chooseCity(user) {
  await user.type(screen.getByLabelText('City or area'), 'Nagpur')
  await user.click(screen.getByRole('button', { name: 'Search' }))
  await user.click(
    await screen.findByRole('button', { name: /Nagpur, Maharashtra/ }),
  )
}

describe('App flow', () => {
  it('shows an empty state and asks for a city first', async () => {
    const user = userEvent.setup()
    render(<App search={search} advice={vi.fn()} note={vi.fn()} />)
    expect(screen.getByText(/Your plan appears here/)).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Get my air plan' }))
    expect(screen.getByText(/Search for your city/)).toBeInTheDocument()
    expect(screen.getByLabelText('City or area')).toHaveAttribute(
      'aria-invalid',
      'true',
    )
  })

  it('has no axe violations on the first screen', async () => {
    const { container } = render(<App />)
    expect(await axe(container)).toHaveNoViolations()
  })
})

describe('PlaceSearch', () => {
  const setup = (props) => {
    const onSelect = vi.fn()
    render(
      <PlaceSearch
        selected={null}
        onSelect={onSelect}
        search={search}
        {...props}
      />,
    )
    return onSelect
  }

  it('lists results and reports the selection', async () => {
    const user = userEvent.setup()
    const onSelect = setup()
    await user.type(screen.getByLabelText('City or area'), 'Nagpur')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(
      await screen.findByText('1 place found. Choose one.'),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /Nagpur/ }))
    expect(onSelect).toHaveBeenCalledWith(place)
  })

  it('validates short input and handles empty, failed and rate-limited searches', async () => {
    const user = userEvent.setup()
    const fn = vi.fn()
    render(<PlaceSearch selected={null} onSelect={() => {}} search={fn} />)
    const input = screen.getByLabelText('City or area')
    await user.type(input, 'a')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getByText('Type at least two letters.')).toBeInTheDocument()
    await user.type(input, 'b')
    fn.mockResolvedValueOnce([])
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText(/No places found/)).toBeInTheDocument()
    fn.mockRejectedValueOnce(new ApiError('rate_limited'))
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText(/Too many searches/)).toBeInTheDocument()
    fn.mockRejectedValueOnce(new ApiError('network'))
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(await screen.findByText(/Could not search/)).toBeInTheDocument()
  })

  it('shows the chosen place', () => {
    render(<PlaceSearch selected={place} onSelect={() => {}} search={search} />)
    expect(screen.getByText(place.label)).toBeInTheDocument()
  })
})

describe('full result view', () => {
  it('shows air, chart, plan and AI note, and passes axe', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <App
        search={search}
        advice={vi.fn(async () => advice)}
        note={vi.fn(async () => note)}
      />,
    )
    await chooseCity(user)
    await user.click(screen.getByRole('button', { name: 'Get my air plan' }))
    expect(
      await screen.findByRole('heading', { name: /Air in Nagpur/ }),
    ).toBeInTheDocument()
    expect(screen.getByText('132')).toBeInTheDocument()
    expect(
      screen.getByText('Unhealthy for sensitive groups'),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('img', { name: /Hourly PM2.5 forecast/ }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Plan today' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('A hazy afternoon')).toBeInTheDocument()
    expect(screen.getAllByText(/Impact:/).length).toBeGreaterThan(3)
    expect(await axe(container)).toHaveNoViolations()
  })

  it('keeps the plan when the AI note is unavailable', async () => {
    const user = userEvent.setup()
    render(
      <App
        search={search}
        advice={vi.fn(async () => advice)}
        note={vi.fn(async () => null)}
      />,
    )
    await chooseCity(user)
    await user.click(screen.getByRole('button', { name: 'Get my air plan' }))
    expect(
      await screen.findByText(/AI note is not available/),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { name: 'Plan today' }),
    ).toBeInTheDocument()
  })

  it('sends the chosen household profile', async () => {
    const user = userEvent.setup()
    const fn = vi.fn(async () => advice)
    render(<App search={search} advice={fn} note={vi.fn(async () => null)} />)
    await chooseCity(user)
    await user.click(screen.getByLabelText('Children under 12'))
    await user.selectOptions(
      screen.getByLabelText('What do you cook with?'),
      'biomass',
    )
    await user.click(screen.getByRole('button', { name: 'Get my air plan' }))
    await waitFor(() => expect(fn).toHaveBeenCalled())
    expect(fn.mock.calls[0][1]).toMatchObject({
      children: true,
      cooking: 'biomass',
    })
  })

  it.each([
    ['rate_limited', /Too many requests/],
    ['unavailable', /unavailable right now/],
    ['network', /Could not reach the server/],
  ])('shows a clear message for %s', async (code, text) => {
    const user = userEvent.setup()
    render(
      <App
        search={search}
        advice={vi.fn(async () => {
          throw new ApiError(code)
        })}
        note={vi.fn()}
      />,
    )
    await chooseCity(user)
    await user.click(screen.getByRole('button', { name: 'Get my air plan' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(text)
  })

  it('treats unknown errors as network errors', async () => {
    const user = userEvent.setup()
    render(
      <App
        search={search}
        advice={vi.fn(async () => {
          throw new Error('x')
        })}
        note={vi.fn()}
      />,
    )
    await chooseCity(user)
    await user.click(screen.getByRole('button', { name: 'Get my air plan' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /Could not reach/,
    )
  })
})

describe('components', () => {
  it('chart handles no forecast and marks the cleanest window', () => {
    const { container, rerender } = render(
      <ForecastChart facts={{ ...facts, forecast: [] }} />,
    )
    expect(container).toBeEmptyDOMElement()
    rerender(<ForecastChart facts={facts} />)
    expect(container.querySelectorAll('.is-clean')).toHaveLength(2)
    const table = screen.getByRole('table', { hidden: true })
    expect(
      within(table).getAllByText('Cleanest window', { ignore: 'x' }).length,
    ).toBe(2)
    rerender(<ForecastChart facts={{ ...facts, cleanest: null }} />)
    expect(container.querySelectorAll('.is-clean')).toHaveLength(0)
  })

  it('note card shows loading and ready states', () => {
    const { rerender } = render(<NoteCard state="loading" note={null} />)
    expect(screen.getByText(/Writing a personal note/)).toBeInTheDocument()
    rerender(<NoteCard state="ready" note={note} />)
    expect(screen.getByText('Wash up')).toBeInTheDocument()
  })

  it('error boundary shows a fallback instead of a blank page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    const Boom = () => {
      throw new Error('boom')
    }
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('alert')).toHaveTextContent(/Something went wrong/)
  })
})

describe('api service', () => {
  const ok = (body) => vi.fn(async () => jsonResponse(body))

  it('finds places and validates the shape', async () => {
    const fetchFn = ok({ places: [place] })
    expect(await findPlaces(' Nagpur ', { fetchFn })).toEqual([place])
    expect(fetchFn.mock.calls[0][0]).toBe('/api/places?q=Nagpur')
    await expect(findPlaces('x', { fetchFn: ok({}) })).rejects.toMatchObject({
      code: 'unavailable',
    })
  })

  it('posts the place and profile for advice', async () => {
    const fetchFn = ok(advice)
    await getAdvice(place, PROFILE, { fetchFn })
    const [url, init] = fetchFn.mock.calls[0]
    expect(url).toBe('/api/advice')
    expect(JSON.parse(init.body)).toEqual({
      lat: 21.1,
      lon: 79.1,
      label: place.label,
      profile: PROFILE,
    })
    await expect(
      getAdvice(place, PROFILE, { fetchFn: ok({ nope: 1 }) }),
    ).rejects.toMatchObject({ code: 'unavailable' })
  })

  it('maps failures to error codes', async () => {
    await expect(
      getAdvice(place, PROFILE, { fetchFn: async () => jsonResponse({}, 429) }),
    ).rejects.toMatchObject({ code: 'rate_limited' })
    await expect(
      getAdvice(place, PROFILE, { fetchFn: async () => jsonResponse({}, 500) }),
    ).rejects.toMatchObject({ code: 'unavailable' })
    await expect(
      getAdvice(place, PROFILE, {
        fetchFn: async () => {
          throw new TypeError('x')
        },
      }),
    ).rejects.toMatchObject({ code: 'network' })
  })

  it('never throws for the AI note', async () => {
    expect(await getNote(place, PROFILE, { fetchFn: ok({ note }) })).toEqual(
      note,
    )
    expect(await getNote(place, PROFILE, { fetchFn: ok({}) })).toBeNull()
    expect(
      await getNote(place, PROFILE, {
        fetchFn: async () => jsonResponse({}, 502),
      }),
    ).toBeNull()
  })

  it('getSensor returns the reading or null and never throws', async () => {
    const sensor = { aqi: 90 }
    expect(await getSensor(place, { fetchFn: ok({ sensor }) })).toEqual(sensor)
    expect(await getSensor(place, { fetchFn: ok({ sensor: null }) })).toBeNull()
    expect(
      await getSensor(place, { fetchFn: async () => jsonResponse({}, 503) }),
    ).toBeNull()
    const fetchFn = ok({ sensor })
    await getSensor({ latitude: 21.1, longitude: 79.2 }, { fetchFn })
    expect(fetchFn.mock.calls[0][0]).toBe('/api/sensor?lat=21.1&lon=79.2')
  })

  it('uses global fetch by default', async () => {
    const spy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(jsonResponse({ places: [] }))
    expect(await findPlaces('Nagpur')).toEqual([])
    spy.mockRestore()
  })
})
