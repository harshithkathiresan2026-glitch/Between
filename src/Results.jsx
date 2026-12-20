import './Results.css'

const pct = (x) => (x == null ? null : Math.round(x * 100))

function verdict(opt) {
  const r = opt.within_buffer_rate
  if (opt.confidence === 'insufficient' || r == null) {
    return { label: 'Not enough data', tone: 'muted' }
  }
  if (r >= 0.95) return { label: 'Comfortable', tone: 'good' }
  if (r >= 0.85) return { label: 'Mostly on time', tone: 'ok' }
  if (r >= 0.7) return { label: 'Tight', tone: 'warn' }
  return { label: 'Risky', tone: 'bad' }
}

function delayText(minutes) {
  if (minutes == null) return 'not available'
  if (minutes < 0) return `${Math.abs(minutes)} min early`
  if (minutes === 0) return 'on time'
  return `${minutes} min late`
}

function RainRow({ label, side }) {
  if (!side) {
    return (
      <div className="rain-row">
        <span className="rain-label">{label}</span>
        <span className="rain-na">not enough runs to compare</span>
      </div>
    )
  }
  const p = pct(side.within_buffer_rate)
  return (
    <div className="rain-row">
      <span className="rain-label">{label}</span>
      <div className="rain-track">
        <div className="rain-fill" style={{ width: `${p}%` }} />
      </div>
      <span className="rain-value">
        {p}% <small>of {side.sample_size} runs</small>
      </span>
    </div>
  )
}

function OptionCard({ opt }) {
  const v = verdict(opt)
  const p = pct(opt.within_buffer_rate)
  return (
    <article className={`option-card tone-${v.tone}`}>
      <header className="option-head">
        <div>
          <h3>{opt.train_name}</h3>
          <p className="option-meta">
            #{opt.train_no} · {opt.kind}
          </p>
        </div>
        <span className={`badge badge-${v.tone}`}>{v.label}</span>
      </header>

      <p className="option-times">
        Departs <strong>{opt.scheduled_departure}</strong> · Arrives{' '}
        <strong>{opt.scheduled_arrival}</strong> ·{' '}
        <strong>{opt.buffer_min} min</strong> to spare
      </p>

      {p != null ? (
        <p className="option-rate">
          <span className="rate-number">{p}%</span> of{' '}
          <strong>{opt.sample_size}</strong> past runs arrived within your
          buffer
        </p>
      ) : (
        <p className="option-rate">
          Only {opt.sample_size} past runs, so we can't give a reliable figure.
        </p>
      )}

      {opt.median_delay != null && (
        <p className="option-stats">
          Typically {delayText(opt.median_delay)}. In 9 out of 10 runs, no more
          than {opt.p90_delay} min late.
        </p>
      )}

      <div className="rain-block">
        <p className="rain-title">Dry days vs rainy days</p>
        <RainRow label="Dry" side={opt.rain_comparison?.dry} />
        <RainRow label="Rainy" side={opt.rain_comparison?.rainy} />
      </div>

      {opt.warnings?.length > 0 && (
        <ul className="warnings">
          {opt.warnings.map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      )}
    </article>
  )
}

export default function Results({ query, result, loading, error, onEdit }) {
  const summary = (
    <div className="results-summary">
      <p>
        <strong>{query.origin}</strong> → <strong>{query.destination}</strong>{' '}
        · arrive by <strong>{query.deadline}</strong>
        {Number(query.lastMile) > 0 && <> · {query.lastMile} min to venue</>}
        {query.rain !== 'all' && <> · {query.rain} days only</>}
      </p>
    </div>
  )

  let body = null
  if (loading) {
    body = <p className="results-note">Checking six months of train history…</p>
  } else if (error) {
    body = <p className="results-error">{error}</p>
  } else if (result) {
    const { status, options = [], message, suggestions = [] } = result
    if (status === 'ok' && options.length > 0) {
      body = (
        <>
          <p className="results-intro">
            Here is how each train that gets you there in time has behaved
            historically, most reliable first.
          </p>
          <div className="option-list">
            {options.map((o) => (
              <OptionCard key={o.train_no} opt={o} />
            ))}
          </div>
          {result.trains_without_data > 0 && (
            <p className="results-note">
              {result.trains_without_data} other train(s) on this route have no
              reported arrival data, so they are not shown.
            </p>
          )}
        </>
      )
    } else {
      body = (
        <div className="results-empty">
          <p>{message || 'We could not analyse this journey.'}</p>
          {suggestions.length > 0 && (
            <p>
              Did you mean:{' '}
              {suggestions.map((s) => s.name ?? s).join(', ')}?
            </p>
          )}
        </div>
      )
    }
  }

  return (
    <section className="journey-page results-page">
      <p className="eyebrow">YOUR JOURNEY</p>
      <h1>
        How reliable is <em>each train?</em>
      </h1>
      {summary}
      {body}

      {result?.limitations?.length > 0 && (
        <div className="limitations">
          <p className="limitations-title">Good to know</p>
          <ul>
            {result.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      )}

      <button className="primary-button" onClick={onEdit}>
        Change journey details ↗
      </button>
    </section>
  )
}
