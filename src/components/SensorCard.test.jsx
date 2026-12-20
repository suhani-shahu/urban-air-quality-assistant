import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import SensorCard from './SensorCard.jsx'

const sensor = {
  station: 'Civil Lines, Nagpur',
  aqi: 132,
  pm2_5: 98,
  pm10: null,
  distanceKm: 3.2,
  time: '2026-12-21 00:00',
}

describe('SensorCard', () => {
  it('renders nothing before a request', () => {
    const { container } = render(
      <SensorCard state="idle" sensor={null} modelAqi={93} />,
    )
    expect(container).toBeEmptyDOMElement()
  })
  it('shows the sensor next to the model value', () => {
    render(<SensorCard state="ready" sensor={sensor} modelAqi={93} />)
    expect(screen.getByText(/Civil Lines, Nagpur/)).toBeInTheDocument()
    expect(screen.getByText(/3.2 km away/)).toBeInTheDocument()
    expect(screen.getByText('132')).toBeInTheDocument()
    expect(screen.getByText('93')).toBeInTheDocument()
    expect(screen.getByText(/PM2.5 98/)).toBeInTheDocument()
    expect(screen.queryByText(/PM10/)).toBeNull()
  })
  it('says so when no sensor is close enough', () => {
    render(<SensorCard state="unavailable" sensor={null} modelAqi={93} />)
    expect(screen.getByText(/No recent sensor reading/)).toBeInTheDocument()
  })
})
