import { useState } from 'react'
import './App.css'
import { postJson } from './api'
import Results from './Results'
import StationInput from './StationInput'

function App() {
  const [page, setPage] = useState('home')
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [date, setDate] = useState('')
  const [deadline, setDeadline] = useState('')
  const [lastMile, setLastMile] = useState('0')
  const [rain, setRain] = useState('all')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    setPage('confirmation')
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const { data } = await postJson('/api/analyse-journey', {
        origin,
        destination,
        deadline,
        last_mile_min: Number(lastMile) || 0,
        rain,
        max_options: 10,
      })
      if (!data) throw new Error('The server sent an unexpected reply.')
      setResult(data)
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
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
              TRAVEL WITH CONFIDENCE
            </p>

            <h1>
              Every journey
              <br />
              has a <em>deadline.</em>
              <br />
              Let's make it.
            </h1>

            <p className="hero-description">
              Important interview? First day at college?
              An unfamiliar city?
              <br />
              Understand the uncertainty before you leave.
            </p>

            <button
              className="nav-button hero-cta"
              onClick={() => setPage('journey')}
            >
              Plan your journey ↗
            </button>

            <p className="hero-note">
              A calmer way to travel, one journey at a time.
            </p>
          </div>

          <div className="hero-card">
            <p className="card-label">YOUR JOURNEY, YOUR TIME</p>

            <div className="journey-illustration">
              <div className="journey-line">
                <span className="station-dot"></span>
                <div className="line-track"></div>
                <span className="station-dot destination-dot"></span>
              </div>

              <div className="station-labels">
                <div>
                  <strong>WHERE YOU ARE</strong>
                  <span>Your starting point</span>
                </div>

                <div className="destination-label">
                  <strong>WHERE YOU NEED TO BE</strong>
                  <span>Your destination</span>
                </div>
              </div>
            </div>

            <div className="card-divider"></div>

            <p className="card-message">
              The important part isn't just
              <br />
              getting there.
            </p>

            <p className="card-submessage">
              It's getting there when it matters.
            </p>

            <div className="card-footer">
              <span>HISTORICAL JOURNEY INSIGHTS</span>
              <span>CHENNAI, INDIA</span>
            </div>
          </div>
        </section>
      )}

      {page === 'journey' && (
        <section className="journey-page">
          <div className="journey-page-heading">
            <p className="eyebrow">YOUR NEXT JOURNEY</p>
            <h1>Let's get you <em>there.</em></h1>
            <p>
              Tell us where you're headed. We'll help you understand the journey ahead.
            </p>
          </div>

          <form className="journey-form" onSubmit={handleSubmit}>
            <StationInput
              label="Starting point"
              value={origin}
              onChange={setOrigin}
              placeholder="e.g. Tambaram"
            />

            <StationInput
              label="Destination"
              value={destination}
              onChange={setDestination}
              placeholder="e.g. Chennai Egmore"
            />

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
                I need to arrive by
                <input
                  type="time"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="form-row">
              <label>
                Minutes from the station to your venue
                <input
                  type="number"
                  min="0"
                  value={lastMile}
                  onChange={(e) => setLastMile(e.target.value)}
                />
              </label>

              <label>
                Weather to check
                <select value={rain} onChange={(e) => setRain(e.target.value)}>
                  <option value="all">All days</option>
                  <option value="dry">Dry days</option>
                  <option value="rainy">Rainy days</option>
                </select>
              </label>
            </div>

            <button type="submit" className="primary-button">
              Check my journey <span>↗</span>
            </button>
          </form>
        </section>
      )}

      {page === 'confirmation' && (
        <Results
          query={{ origin, destination, date, deadline, lastMile, rain }}
          result={result}
          loading={loading}
          error={error}
          onEdit={() => setPage('journey')}
        />
      )}

      <footer className="footer">
        <span>BETWEEN. © 2026</span>
        <span>Built for the journeys that matter.</span>
      </footer>
    </main>
  )
}

export default App