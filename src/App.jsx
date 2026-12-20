
import { useState } from 'react'
import './App.css'

// Change this later to the shared backend URL if needed.
const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:5000'

function App() {
  const [page, setPage] = useState('home')

  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [date, setDate] = useState('')
  const [deadline, setDeadline] = useState('')
  const [lastMile, setLastMile] = useState('20')
  const [rain, setRain] = useState('all')

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [suggestions, setSuggestions] = useState([])
  const [result, setResult] = useState(null)

  const formatRate = (rate, sampleSize) => {
    if (rate == null || sampleSize == null) {
      return 'Not enough data'
    }

    return `${(rate * 100).toFixed(1)}% of ${sampleSize} past runs`
  }

  const formatMinutes = (value) => {
    if (value == null) return 'Not enough data'
    return `${value} minutes`
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    setLoading(true)
    setError('')
    setSuggestions([])
    setResult(null)

    const requestBody = {
      origin: origin.trim(),
      destination: destination.trim(),
      deadline,
      last_mile_min: Number(lastMile),
      rain,
      max_options: 10,
    }

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/analyse-journey`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestBody),
        }
      )

      const data = await response.json()

      if (response.status === 400) {
        setError(data.message || 'Please check your station details.')
        setSuggestions(data.suggestions || [])
        return
      }

      if (!response.ok) {
        throw new Error(
          data.message || 'The journey service could not process your request.'
        )
      }

      // HTTP 200 results, including no_service and insufficient_data,
      // are normal responses and should be displayed to the user.
      setResult(data)
      setPage('confirmation')
    } catch (err) {
      setError(
        err.message ||
        'Could not connect to the journey service. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  const handleNewJourney = () => {
    setResult(null)
    setError('')
    setSuggestions([])
    setPage('journey')
  }

  return (
    <main className="app">
      <nav className="navbar">
        <button className="brand" onClick={() => setPage('home')}>
          BETWEEN<span>.</span>
        </button>

        <span className="nav-caption">A LITTLE MORE CERTAINTY</span>

        {page !== 'home' && (
          <button className="nav-button" onClick={() => setPage('home')}>
            Back to home
          </button>
        )}
      </nav>

      {page === 'home' && (
        <section className="hero-section">
          <div className="hero-content">
            <p className="eyebrow">
              <span className="eyebrow-dot"></span>
              A LITTLE PREPARATION GOES A LONG WAY
            </p>

            <h1>
              Be there
              <br />
              when it <em>matters.</em>
            </h1>

            <p className="hero-description">
              An exam, an interview or your first day somewhere new.
              <br />
              See how trains on your route have performed in the past,
              so you can plan with a little more confidence.
            </p>

            <button
              className="nav-button hero-cta"
              onClick={() => setPage('journey')}
            >
              Plan a trip ↗
            </button>

            <p className="hero-note">
              Thoughtful planning, backed by past train journeys in Chennai.
            </p>
          </div>

          <div className="hero-card">
            <p className="card-label">A JOURNEY, FROM HERE TO THERE</p>

            <div className="journey-illustration">
              <div className="journey-line">
                <span className="station-dot"></span>
                <div className="line-track"></div>
                <span className="station-dot destination-dot"></span>
              </div>

              <div className="station-labels">
                <div>
                  <strong>YOUR STARTING POINT</strong>
                  <span>Where the day begins</span>
                </div>

                <div className="destination-label">
                  <strong>YOUR DESTINATION</strong>
                  <span>Where you need to be</span>
                </div>
              </div>
            </div>

            <div className="card-divider"></div>

            <p className="card-message">
              It's not just about the journey.
              <br />
              It's about being there.
            </p>

            <p className="card-submessage">
              A little more clarity for the moments that count.
            </p>

            <div className="card-footer">
              <span>INSIGHTS FROM PAST JOURNEYS</span>
              <span>CHENNAI, INDIA</span>
            </div>
          </div>
        </section>
      )}

      {page === 'journey' && (
        <section className="journey-page">
          <div className="journey-page-heading">
            <p className="eyebrow">LET'S START WITH THE DETAILS</p>
            <h1>
              Where do you need to <em>be?</em>
            </h1>
            <p>
              Tell us about your route and when you need to arrive.
              We'll look at what past train journeys can tell us.
            </p>
          </div>

          <form className="journey-form" onSubmit={handleSubmit}>
            <label>
              Where are you starting?
              <input
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="e.g. Tambaram"
                required
              />
            </label>

            <label>
              Where are you going?
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Chengalpattu"
                required
              />
            </label>

            <div className="form-row">
              <label>
                Travel date
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>

              <label>
                What time do you need to arrive?
                <input
                  type="time"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                />
              </label>
            </div>

            <label>
              Extra travel time after the station (minutes)
              <input
                type="number"
                min="0"
                value={lastMile}
                onChange={(e) => setLastMile(e.target.value)}
                required
              />
              <small>
                Allow time to get from the station to your final destination.
              </small>
            </label>

            <label>
              Weather
              <select
                value={rain}
                onChange={(e) => setRain(e.target.value)}
              >
                <option value="all">Any weather</option>
                <option value="dry">Dry days</option>
                <option value="rainy">Rainy days</option>
              </select>
            </label>

            {error && (
              <div className="error-message" role="alert">
                <p>{error}</p>

                {suggestions.length > 0 && (
                  <div>
                    <p>Were you looking for one of these?</p>
                    {suggestions.map((station, index) => (
                      <button
                        type="button"
                        key={station.code || index}
                        onClick={() => {
                          if (
                            origin.toLowerCase().includes(
                              station.name.toLowerCase()
                            )
                          ) {
                            setOrigin(station.name)
                          } else {
                            setDestination(station.name)
                          }

                          setError('')
                          setSuggestions([])
                        }}
                      >
                        {station.name}
                        {station.code ? ` (${station.code})` : ''}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="submit"
              className="primary-button"
              disabled={loading}
            >
              {loading ? 'Checking past journeys...' : 'Find my journey'}
              {!loading && <span> ↗</span>}
            </button>
          </form>

          <p className="historical-note">
            This estimate uses historical train data, not live train status.
            Your selected travel date is not used in the historical calculation.
          </p>
        </section>
      )}

      {page === 'confirmation' && result && (
        <section className="journey-page confirmation-page">
          <p className="eyebrow">A LOOK AT YOUR JOURNEY</p>
          <h1>
            Here's what the past data <em>shows.</em>
          </h1>

          <div className="confirmation-details">
            <p><strong>Starting point</strong> {origin}</p>
            <p><strong>Destination</strong> {destination}</p>
            <p><strong>Travel date</strong> {date}</p>
            <p><strong>Arrival deadline</strong> {deadline}</p>
            <p><strong>Extra travel time</strong> {lastMile} minutes</p>
            <p>
              <strong>Weather</strong>{' '}
              {rain === 'all' ? 'Any weather' : rain === 'dry' ? 'Dry days' : 'Rainy days'}
            </p>
          </div>

          <div className="journey-result">
            <h2>Past train performance</h2>

            {result.message && <p>{result.message}</p>}

            {result.status && (
              <p>
                <strong>Assessment:</strong>{' '}
                {result.status.replaceAll('_', ' ')}
              </p>
            )}

            {result.options?.length > 0 ? (
              result.options.map((option, index) => (
                <div
                  className="option-card"
                  key={option.train_no || index}
                >
                  <h3>{option.train_name || `Train option ${index + 1}`}</h3>

                  {option.train_no && (
                    <p><strong>Train number:</strong> {option.train_no}</p>
                  )}

                  <p>
                    <strong>Scheduled arrival:</strong>{' '}
                    {option.scheduled_arrival || 'Not available'}
                  </p>

                  <p>
                    <strong>Past runs within your buffer:</strong>{' '}
                    {formatRate(
                      option.within_buffer_rate,
                      option.sample_size
                    )}
                  </p>

                  <p>
                    <strong>Median delay:</strong>{' '}
                    {formatMinutes(option.median_delay)}
                  </p>

                  <p>
                    <strong>90th percentile delay:</strong>{' '}
                    {formatMinutes(option.p90_delay)}
                  </p>

                  <p>
                    <strong>Data confidence:</strong>{' '}
                    {option.confidence || 'Not enough data'}
                  </p>

                  {option.warnings?.length > 0 && (
                    <div>
                      <strong>Things to keep in mind</strong>
                      <ul>
                        {option.warnings.map((warning, i) => (
                          <li key={i}>{warning}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {option.rain_comparison && (
                    <div>
                      <strong>Weather comparison</strong>
                      <p>
                        Dry days: {formatMinutes(
                          option.rain_comparison.dry?.p90_delay
                        )} 90th percentile delay
                      </p>
                      <p>
                        Rainy days: {formatMinutes(
                          option.rain_comparison.rainy?.p90_delay
                        )} 90th percentile delay
                      </p>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <p>
                {result.message ||
                  'No train options are available for this assessment.'}
              </p>
            )}

            {result.warnings?.length > 0 && (
              <div>
                <h3>Good to know</h3>
                <ul>
                  {result.warnings.map((warning, index) => (
                    <li key={index}>{warning}</li>
                  ))}
                </ul>
              </div>
            )}

            {result.data_period && (
              <p>
                <strong>Data period:</strong>{' '}
                {typeof result.data_period === 'string'
                  ? result.data_period
                  : `${result.data_period.start || ''} – ${result.data_period.end || ''}`}
              </p>
            )}

            {result.limitations && (
              <div>
                <h3>About this estimate</h3>
                {Array.isArray(result.limitations) ? (
                  <ul>
                    {result.limitations.map((item, index) => (
                      <li key={index}>{item}</li>
                    ))}
                  </ul>
                ) : (
                  <p>{result.limitations}</p>
                )}
              </div>
            )}

            <p className="historical-note">
              BETWEEN uses historical data, not live train status.
              These insights are estimates, not a guarantee of arrival.
            </p>
          </div>

          <button
            className="primary-button"
            onClick={handleNewJourney}
          >
            Check another route ↗
          </button>
        </section>
      )}

      <footer className="footer">
        <span>BETWEEN. © 2026</span>
        <span>Made for the journeys that matter.</span>
      </footer>
    </main>
  )
}

export default App
