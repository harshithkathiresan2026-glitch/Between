
import { useState } from 'react'
import './App.css'

function App() {
  const [page, setPage] = useState('home')
  const [origin, setOrigin] = useState('')
  const [destination, setDestination] = useState('')
  const [date, setDate] = useState('')
  const [deadline, setDeadline] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    setPage('confirmation')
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
            <label>
              Starting point
              <input
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="e.g. Tambaram"
                required
              />
            </label>

            <label>
              Destination
              <input
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="e.g. Chennai Central"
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
                I need to arrive by
                <input
                  type="time"
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  required
                />
              </label>
            </div>

            <button type="submit" className="primary-button">
              Check my journey <span>↗</span>
            </button>
          </form>
        </section>
      )}

      {page === 'confirmation' && (
        <section className="journey-page confirmation-page">
          <p className="eyebrow">JOURNEY DETAILS SAVED</p>
          <h1>Your journey <em>starts here.</em></h1>
          <p>
            We've captured your details. Historical journey insights will appear here once connected to the journey engine.
          </p>

          <div className="confirmation-details">
            <p><strong>From</strong> {origin}</p>
            <p><strong>To</strong> {destination}</p>
            <p><strong>Date</strong> {date}</p>
            <p><strong>Arrival deadline</strong> {deadline}</p>
          </div>

          <button
            className="primary-button"
            onClick={() => setPage('journey')}
          >
            Edit journey details ↗
          </button>
        </section>
      )}

      <footer className="footer">
        <span>BETWEEN. © 2026</span>
        <span>Built for the journeys that matter.</span>
      </footer>
    </main>
  )
}

export default App
